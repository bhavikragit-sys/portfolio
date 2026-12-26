'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useDragControls } from 'motion/react';
import { subscribeToMasterTicker } from '@/lib/motion/ticker';
import { StackSys } from './StackSys';
import styles from './SystemCanvas.module.scss';

const HEX_STRINGS = [
  { addr: '0x00', val: "'full-stack architecture'" },
  { addr: '0x01', val: "'interface engineering'" },
  { addr: '0x02', val: "'product thinking'" },
  { addr: '0x03', val: "'problem solving'" },
  { addr: '0x04', val: "'performance'" },
  { addr: '0x05', val: "'accessibility'" },
] as const;

interface GridControls {
  scale: number; // 0.6..1.8
  phase: number; // 0..100
  density: number; // 0.25..1.0
}

function GridMatrix({ controls }: { controls: GridControls }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctrlRef = useRef(controls);

  useEffect(() => {
    ctrlRef.current = controls;
  }, [controls]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 256;
    const H = 148;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let mx = -999;
    let my = -999;
    let visible = true;
    let lastDraw = 0;

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * W;
      my = ((e.clientY - rect.top) / Math.max(1, rect.height)) * H;
    };
    const onLeave = () => {
      mx = -999;
      my = -999;
    };

    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', onLeave);

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    io.observe(canvas);

    const unsubscribe = subscribeToMasterTicker((timeSec) => {
      if (!visible) return;
      if (!calm && timeSec - lastDraw < 0.04) return;
      lastDraw = timeSec;

      const { scale, phase, density } = ctrlRef.current;
      const cell = Math.round(14 / Math.max(0.65, Math.min(1.6, scale)));
      const cols = Math.floor(W / cell);
      const rows = Math.floor(H / cell);
      const pOff = (phase / 100) * Math.PI * 2;
      const t = calm ? 0 : timeSec * 1.4;

      ctx.clearRect(0, 0, W, H);
      ctx.font = `700 ${Math.max(8, Math.round(cell * 0.72))}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const x = c * cell + cell / 2;
          const y = r * cell + cell / 2;

          const wave =
            Math.sin(c * 0.42 + t + pOff) * Math.cos(r * 0.38 - t * 0.7 + pOff);
          const norm = (wave + 1) * 0.5;

          const dist = Math.hypot(x - mx, y - my);
          const near = Math.max(0, 1 - dist / 58);

          if (norm > density && near < 0.15) continue;

          if (near > 0.35) {
            ctx.fillStyle = '#ff2b24';
            ctx.fillText('+', x, y);
          } else if (norm > 0.52) {
            ctx.fillStyle = `rgba(236, 233, 225, ${(0.38 + norm * 0.52).toFixed(2)})`;
            ctx.fillText('+', x, y);
          } else {
            ctx.fillStyle = 'rgba(141, 138, 132, 0.5)';
            ctx.fillText('-', x, y);
          }
        }
      }
    });

    return () => {
      unsubscribe();
      io.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={256}
      height={148}
      className={styles.gridCanvas}
      aria-label="Interactive plus and minus character matrix reacting to cursor proximity"
    />
  );
}

function CornerHandles() {
  return (
    <>
      <span className={`${styles.handle} ${styles.hTL}`} aria-hidden="true" />
      <span className={`${styles.handle} ${styles.hTR}`} aria-hidden="true" />
      <span className={`${styles.handle} ${styles.hBL}`} aria-hidden="true" />
      <span className={`${styles.handle} ${styles.hBR}`} aria-hidden="true" />
    </>
  );
}

export function SystemCanvas() {
  const stageRef = useRef<HTMLDivElement>(null);
  const stackDragControls = useDragControls();
  const zRef = useRef(5);
  const [isDesktop, setIsDesktop] = useState(false);
  const [resetTick, setResetTick] = useState(0);
  const [controls, setControls] = useState<GridControls>({
    scale: 1,
    phase: 24,
    density: 0.68,
  });

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1100px)');
    const sync = () => setIsDesktop(mq.matches);
    const t = window.setTimeout(sync, 0);
    mq.addEventListener('change', sync);
    return () => {
      window.clearTimeout(t);
      mq.removeEventListener('change', sync);
    };
  }, []);

  const bringToFront = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    zRef.current += 1;
    el.style.zIndex = String(zRef.current);
  }, []);

  const handleReset = () => {
    setResetTick((t) => t + 1);
    const mods = stageRef.current?.querySelectorAll<HTMLElement>('[data-sys-mod]');
    mods?.forEach((m) => {
      m.style.zIndex = '';
    });
    zRef.current = 5;
  };

  const modTransition = (idx: number) =>
    resetTick > 0
      ? { type: 'spring' as const, stiffness: 360, damping: 28, delay: idx * 0.045 }
      : { type: 'spring' as const, stiffness: 420, damping: 32 };

  const handleModPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (!isDesktop || (e.target as HTMLElement).closest('input, button')) return;
    bringToFront(e.currentTarget);
  };

  const handleStackPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (!isDesktop) return;
    bringToFront(e.currentTarget);
    if ((e.target as HTMLElement).closest('button, input, a')) return;
    stackDragControls.start(e);
  };

  return (
    <div className={styles.stage} ref={stageRef}>
      <button
        type="button"
        className={styles.resetBtn}
        onClick={handleReset}
      >
        RESET LAYOUT
      </button>

      {/* Module 1: ABOUT.RAW */}
      <motion.article
        key={`about-${resetTick}`}
        className={`${styles.module} ${styles.modAbout}`}
        drag={isDesktop}
        dragConstraints={stageRef}
        dragMomentum={false}
        dragElastic={0.08}
        whileDrag={isDesktop ? { scale: 1.015 } : undefined}
        animate={isDesktop ? { x: 0, y: 0 } : undefined}
        transition={modTransition(0)}
        onPointerDown={handleModPointerDown}
        data-sys-mod="about"
      >
        <CornerHandles />
        <span className={`${styles.tag} ${styles.tagOrange}`}>ABOUT.RAW</span>
        <p className={styles.bio}>
          There is a noticeable gap between software that technically works and
          software that feels effortless to pick up. I spend most of my time in
          that gap—simplifying messy flows, tightening layout rhythm, and
          trimming features until only the useful parts stay.
        </p>
        <p className={styles.bio}>
          When a problem feels complex, I break it into small, verifiable slices
          before reaching for abstractions. I prefer picking up new tools when
          the problem genuinely calls for them, keeping fundamentals sharp so
          decisions stay clear as systems grow.
        </p>
      </motion.article>

      {/* Module 2: INDEX.HEX */}
      <motion.article
        key={`index-${resetTick}`}
        className={`${styles.module} ${styles.modIndex}`}
        drag={isDesktop}
        dragConstraints={stageRef}
        dragMomentum={false}
        dragElastic={0.08}
        whileDrag={isDesktop ? { scale: 1.015 } : undefined}
        animate={isDesktop ? { x: 0, y: 0 } : undefined}
        transition={modTransition(1)}
        onPointerDown={handleModPointerDown}
        data-sys-mod="index"
      >
        <CornerHandles />
        <span className={`${styles.tag} ${styles.tagGreen}`}>INDEX.HEX</span>
        <div className={styles.hexDump}>
          {HEX_STRINGS.map((row) => (
            <div key={row.addr} className={styles.hexRow}>
              <span className={styles.hexAddr}>{row.addr}</span>
              <span className={styles.hexVal}>{row.val}</span>
            </div>
          ))}
          <div className={styles.hexRow}>
            <span className={styles.hexAddr}>0x06</span>
            <span className={styles.hexCursorWrap}>
              <span className={styles.blockCursor} aria-hidden="true" />
            </span>
          </div>
        </div>
      </motion.article>

      {/* Module 3: GRID.SYS */}
      <motion.article
        key={`grid-${resetTick}`}
        className={`${styles.module} ${styles.modGrid}`}
        drag={isDesktop}
        dragConstraints={stageRef}
        dragMomentum={false}
        dragElastic={0.08}
        whileDrag={isDesktop ? { scale: 1.015 } : undefined}
        animate={isDesktop ? { x: 0, y: 0 } : undefined}
        transition={modTransition(2)}
        onPointerDown={handleModPointerDown}
        data-sys-mod="grid"
      >
        <CornerHandles />
        <span className={`${styles.tag} ${styles.tagBlue}`}>GRID.SYS</span>
        <GridMatrix controls={controls} />
      </motion.article>

      {/* Module 4: CTRL.SYS */}
      <motion.article
        key={`ctrl-${resetTick}`}
        className={`${styles.module} ${styles.modCtrl}`}
        drag={isDesktop}
        dragConstraints={stageRef}
        dragMomentum={false}
        dragElastic={0.08}
        whileDrag={isDesktop ? { scale: 1.015 } : undefined}
        animate={isDesktop ? { x: 0, y: 0 } : undefined}
        transition={modTransition(3)}
        onPointerDown={handleModPointerDown}
        data-sys-mod="ctrl"
      >
        <CornerHandles />
        <span className={`${styles.tag} ${styles.tagInk}`}>CTRL.SYS</span>
        <div className={styles.sliders}>
          <label className={styles.sliderRow}>
            <span>
              SCALE <em>{controls.scale.toFixed(1)}x</em>
            </span>
            <input
              type="range"
              min="0.7"
              max="1.6"
              step="0.1"
              value={controls.scale}
              onChange={(e) =>
                setControls((c) => ({ ...c, scale: Number(e.target.value) }))
              }
            />
          </label>
          <label className={styles.sliderRow}>
            <span>
              PHASE <em>{controls.phase}°</em>
            </span>
            <input
              type="range"
              min="0"
              max="100"
              step="1"
              value={controls.phase}
              onChange={(e) =>
                setControls((c) => ({ ...c, phase: Number(e.target.value) }))
              }
            />
          </label>
          <label className={styles.sliderRow}>
            <span>
              DENSITY <em>{Math.round(controls.density * 100)}%</em>
            </span>
            <input
              type="range"
              min="0.1"
              max="0.85"
              step="0.05"
              value={controls.density}
              onChange={(e) =>
                setControls((c) => ({ ...c, density: Number(e.target.value) }))
              }
            />
          </label>
        </div>
      </motion.article>
      {/* Module 5: STACK.SYS (spans full width beneath existing 4 modules) */}
      <motion.article
        key={`stack-${resetTick}`}
        className={`${styles.module} ${styles.modStack}`}
        drag={isDesktop}
        dragListener={false}
        dragControls={stackDragControls}
        dragConstraints={stageRef}
        dragMomentum={false}
        dragElastic={0.08}
        whileDrag={isDesktop ? { scale: 1.01 } : undefined}
        animate={isDesktop ? { x: 0, y: 0 } : undefined}
        transition={modTransition(4)}
        onPointerDown={handleStackPointerDown}
        data-sys-mod="stack"
      >
        <CornerHandles />
        <span className={`${styles.tag} ${styles.tagInk}`}>STACK.SYS</span>
        <StackSys embedded />
      </motion.article>
    </div>
  );
}
