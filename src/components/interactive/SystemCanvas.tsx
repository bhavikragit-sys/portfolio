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
  scale: number; // 0.7..1.6
  phase: number; // 0..100
  density: number; // 0.1..0.85
  auto: boolean;
}

const DEFAULT_CONTROLS: GridControls = {
  scale: 1,
  phase: 24,
  density: 0.68,
  auto: true,
};

function blendRgb(
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  t: number,
  alpha: number
): string {
  const k = Math.max(0, Math.min(1, t));
  const r = Math.round(from[0] + (to[0] - from[0]) * k);
  const g = Math.round(from[1] + (to[1] - from[1]) * k);
  const b = Math.round(from[2] + (to[2] - from[2]) * k);
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(2)})`;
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
    const CREAM: readonly [number, number, number] = [236, 233, 225];
    const DIM: readonly [number, number, number] = [141, 138, 132];
    const RED: readonly [number, number, number] = [255, 43, 36];

    let mx = -999;
    let my = -999;
    let smoothMx = -999;
    let smoothMy = -999;
    let pointerIn = false;
    let visible = true;
    let pageHidden = typeof document !== 'undefined' ? document.hidden : false;
    let lastTimeSec = -1;
    let lastDraw = -1;

    // Weighted smoothed control values
    let smoothScale = ctrlRef.current.scale;
    let smoothPhase = ctrlRef.current.phase;
    let smoothDensity = ctrlRef.current.density;
    let driftTime = 0;

    // Click radial pulse ripple
    const ripple = { x: W * 0.5, y: H * 0.5, radius: 0, active: false, strength: 0 };

    const getCoords = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * W,
        y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * H,
      };
    };

    const onMove = (e: PointerEvent) => {
      const { x, y } = getCoords(e);
      if (!pointerIn) {
        smoothMx = x;
        smoothMy = y;
      }
      mx = x;
      my = y;
      pointerIn = true;
    };

    const onDown = (e: PointerEvent) => {
      e.stopPropagation();
      if (calm) return;
      const { x, y } = getCoords(e);
      mx = x;
      my = y;
      smoothMx = x;
      smoothMy = y;
      pointerIn = true;
      ripple.x = x;
      ripple.y = y;
      ripple.radius = 4;
      ripple.strength = 1;
      ripple.active = true;
    };

    const onLeave = () => {
      pointerIn = false;
      mx = -999;
      my = -999;
    };

    const onVisibilityChange = () => {
      pageHidden = document.hidden;
      if (!pageHidden) {
        lastTimeSec = -1;
      }
    };

    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('pointercancel', onLeave);
    document.addEventListener('visibilitychange', onVisibilityChange);

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
        if (visible) lastTimeSec = -1;
      },
      { threshold: 0.01 }
    );
    io.observe(canvas);

    let lastCalmKey = '';

    const unsubscribe = subscribeToMasterTicker((timeSec) => {
      if (!visible || pageHidden) return;

      const target = ctrlRef.current;

      if (calm) {
        const key = `${target.scale}|${target.phase}|${target.density}`;
        if (key === lastCalmKey) return;
        lastCalmKey = key;
      } else if (lastDraw >= 0 && timeSec - lastDraw < 0.022) {
        return;
      }

      const dtSec = lastTimeSec < 0 ? 0.016 : Math.min(0.05, timeSec - lastTimeSec);
      lastTimeSec = timeSec;
      lastDraw = timeSec;

      if (calm) {
        smoothScale = target.scale;
        smoothPhase = target.phase;
        smoothDensity = target.density;
      } else {
        const lerpK = 1 - Math.exp(-9 * dtSec);
        smoothScale += (target.scale - smoothScale) * lerpK;
        smoothPhase += (target.phase - smoothPhase) * lerpK;
        smoothDensity += (target.density - smoothDensity) * lerpK;

        if (target.auto) {
          driftTime += dtSec * 1.15;
        }

        if (pointerIn) {
          smoothMx += (mx - smoothMx) * 0.24;
          smoothMy += (my - smoothMy) * 0.24;
        }

        if (ripple.active) {
          ripple.radius += 210 * dtSec;
          ripple.strength = Math.max(0, 1 - ripple.radius / 220);
          if (ripple.strength <= 0.01) ripple.active = false;
        }
      }

      const cell = Math.max(8, Math.round(14 / Math.max(0.65, Math.min(1.6, smoothScale))));
      const cols = Math.floor(W / cell);
      const rows = Math.floor(H / cell);
      const pOff = (smoothPhase / 100) * Math.PI * 2;
      const t = calm ? 0 : driftTime;

      ctx.clearRect(0, 0, W, H);
      ctx.font = `700 ${Math.max(8, Math.round(cell * 0.72))}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const x = c * cell + cell / 2;
          const y = r * cell + cell / 2;

          const wave =
            Math.sin(c * 0.42 + t + pOff) * Math.cos(r * 0.38 - t * 0.72 + pOff);
          const norm = (wave + 1) * 0.5;

          let heat = 0;
          if (pointerIn && !calm) {
            const d2 = (x - smoothMx) ** 2 + (y - smoothMy) ** 2;
            if (d2 < 72 * 72) {
              heat = Math.exp(-d2 / (2 * 28 * 28));
            }
          }

          let rippleHeat = 0;
          if (ripple.active && !calm) {
            const dist = Math.hypot(x - ripple.x, y - ripple.y);
            const delta = dist - ripple.radius;
            if (Math.abs(delta) < 30) {
              rippleHeat =
                Math.exp(-(delta * delta) / (2 * 11 * 11)) * ripple.strength;
            }
          }

          const accent = Math.max(heat, rippleHeat);
          if (norm > smoothDensity && accent < 0.14) continue;

          if (accent > 0.12) {
            const alpha = Math.min(1, 0.42 + accent * 0.58);
            ctx.fillStyle = blendRgb(CREAM, RED, Math.min(1, accent * 1.15), alpha);
            ctx.fillText(accent > 0.28 || norm > 0.48 ? '+' : '-', x, y);
          } else if (norm > 0.52) {
            ctx.fillStyle = blendRgb(DIM, CREAM, (norm - 0.52) / 0.48, 0.42 + norm * 0.5);
            ctx.fillText('+', x, y);
          } else {
            ctx.fillStyle = 'rgba(141, 138, 132, 0.48)';
            ctx.fillText('-', x, y);
          }
        }
      }
    });

    return () => {
      unsubscribe();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('pointercancel', onLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={256}
      height={148}
      className={styles.gridCanvas}
      data-no-cursor-trail="true"
      aria-label="Interactive plus and minus character matrix reacting to cursor proximity and click ripples"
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
  const ctrlDragControls = useDragControls();
  const zRef = useRef(5);
  const [isDesktop, setIsDesktop] = useState(false);
  const [resetTick, setResetTick] = useState(0);
  const [controls, setControls] = useState<GridControls>(DEFAULT_CONTROLS);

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

  const handleCtrlPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (!isDesktop) return;
    bringToFront(e.currentTarget);
    if ((e.target as HTMLElement).closest('button, input, label, a')) return;
    ctrlDragControls.start(e);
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
        className={`${styles.module} ${styles.modCtrl} ${
          controls.auto ? styles.modCtrlAuto : ''
        }`}
        drag={isDesktop}
        dragListener={false}
        dragControls={ctrlDragControls}
        dragConstraints={stageRef}
        dragMomentum={false}
        dragElastic={0.08}
        whileDrag={isDesktop ? { scale: 1.015 } : undefined}
        animate={isDesktop ? { x: 0, y: 0 } : undefined}
        transition={modTransition(3)}
        onPointerDown={handleCtrlPointerDown}
        data-sys-mod="ctrl"
      >
        <CornerHandles />
        <span className={`${styles.tag} ${styles.tagInk}`}>CTRL.SYS</span>
        <div className={styles.sliders}>
          <label className={styles.sliderRow}>
            <span>
              <span>SCALE</span>
              <em>{controls.scale.toFixed(1)}x</em>
            </span>
            <input
              type="range"
              min="0.7"
              max="1.6"
              step="0.1"
              value={controls.scale}
              style={
                {
                  '--pct': `${(((controls.scale - 0.7) / (1.6 - 0.7)) * 100).toFixed(1)}%`,
                } as React.CSSProperties
              }
              onPointerDown={(e) => e.stopPropagation()}
              onChange={(e) =>
                setControls((c) => ({ ...c, scale: Number(e.target.value) }))
              }
            />
          </label>
          <label className={styles.sliderRow}>
            <span>
              <span>PHASE</span>
              <em>{controls.phase}°</em>
            </span>
            <input
              type="range"
              min="0"
              max="100"
              step="1"
              value={controls.phase}
              style={
                {
                  '--pct': `${controls.phase}%`,
                } as React.CSSProperties
              }
              onPointerDown={(e) => e.stopPropagation()}
              onChange={(e) =>
                setControls((c) => ({ ...c, phase: Number(e.target.value) }))
              }
            />
          </label>
          <label className={styles.sliderRow}>
            <span>
              <span>DENSITY</span>
              <em>{Math.round(controls.density * 100)}%</em>
            </span>
            <input
              type="range"
              min="0.1"
              max="0.85"
              step="0.05"
              value={controls.density}
              style={
                {
                  '--pct': `${(((controls.density - 0.1) / (0.85 - 0.1)) * 100).toFixed(1)}%`,
                } as React.CSSProperties
              }
              onPointerDown={(e) => e.stopPropagation()}
              onChange={(e) =>
                setControls((c) => ({ ...c, density: Number(e.target.value) }))
              }
            />
          </label>

          <div className={styles.ctrlActions}>
            <button
              type="button"
              aria-pressed={controls.auto}
              className={`${styles.ctrlBtn} ${
                controls.auto ? styles.ctrlBtnAuto : ''
              }`}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => setControls((c) => ({ ...c, auto: !c.auto }))}
            >
              <i className={styles.autoDot} aria-hidden="true" />
              AUTO
            </button>
            <button
              type="button"
              className={styles.ctrlBtn}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => setControls(DEFAULT_CONTROLS)}
            >
              RESET
            </button>
          </div>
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
