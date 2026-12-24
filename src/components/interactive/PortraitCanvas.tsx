'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { subscribeToMasterTicker } from '@/lib/motion/ticker';
import { usePortfolioUi } from './ResumeContext';
import { useCompanion, type CompanionMood } from './CompanionContext';
import styles from './DeskCompanion.module.scss';

interface Dot {
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  r: number;
  bucket: number;
  ch: string;
  a: number;
}

const CANVAS_W = 452;
const CANVAS_H = 532;
const GLYPHS = '01XYZ';
const BUCKETS = 12;
const IDLE_SLEEP_MS = 30_000;

const BUCKET_COLORS = Array.from({ length: BUCKETS }, (_, i) => {
  const v = i / (BUCKETS - 1);
  const l = Math.round(45 + 210 * v);
  return `rgb(${l},${l},${l})`;
});

const CHEER_DOTS = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2;
  const dist = 64 + (i % 3) * 26;
  return {
    id: i,
    tx: Math.cos(angle) * dist,
    ty: Math.sin(angle) * dist * 0.85,
    color: i % 3 === 0 ? '#35f26a' : i % 3 === 1 ? '#ff2b24' : '#ece9e1',
    size: i % 4 === 0 ? 5 : 3,
    delay: (i % 5) * 0.025,
  };
});

function getMoodParams(mood: CompanionMood) {
  switch (mood) {
    case 'happy':
      return { alpha: 1.0, waveAmp: 1.45, waveSpeed: 620, scanColor: '#35f26a', scanSpeed: 7 };
    case 'surprised':
      return { alpha: 1.0, waveAmp: 1.9, waveSpeed: 360, scanColor: '#ff2b24', scanSpeed: 5 };
    case 'talking':
      return { alpha: 1.0, waveAmp: 1.15, waveSpeed: 740, scanColor: '#ff2b24', scanSpeed: 8 };
    case 'greeting':
      return { alpha: 1.0, waveAmp: 1.25, waveSpeed: 700, scanColor: '#ece9e1', scanSpeed: 8 };
    case 'sleeping':
      return { alpha: 0.72, waveAmp: 0.35, waveSpeed: 1900, scanColor: '#ff2b24', scanSpeed: 19 };
    default:
      return { alpha: 0.96, waveAmp: 0.85, waveSpeed: 900, scanColor: '#ff2b24', scanSpeed: 9 };
  }
}

export function PortraitCanvas({ className }: { className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const { planeSentCount, openResume } = usePortfolioUi();
  const { mood, pulseId, muted, toggleMute, startTour, emit } = useCompanion();
  const prefersReducedMotion = useReducedMotion();

  const [ready, setReady] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [cheering, setCheering] = useState(false);

  const moodRef = useRef<CompanionMood>(mood);
  const sleepingRef = useRef(false);
  const lastCheerCountRef = useRef(0);
  const lastActivityRef = useRef(0);

  useEffect(() => {
    moodRef.current = mood;
    sleepingRef.current = mood === 'sleeping';
  }, [mood]);

  // Close menu on outside click or Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  // Cheer burst when a contact message succeeds
  useEffect(() => {
    if (planeSentCount > 0 && planeSentCount !== lastCheerCountRef.current) {
      lastCheerCountRef.current = planeSentCount;
      lastActivityRef.current = performance.now();
      emit({ type: 'form_success' });
      const tStart = window.setTimeout(() => setCheering(true), 0);
      const tEnd = window.setTimeout(() => setCheering(false), 2600);
      return () => {
        window.clearTimeout(tStart);
        window.clearTimeout(tEnd);
      };
    }
  }, [planeSentCount, emit]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isNarrow = window.innerWidth < 1100;
    const step = isNarrow ? 10 : 7;
    const dots: Dot[] = [];
    let mx = -999;
    let my = -999;
    let pointerActive = false;
    let visible = true;
    let disposed = false;
    let lastDrawTime = 0;

    let cursorNx = 0;
    let cursorNy = 0;
    let smoothNx = 0;
    let smoothNy = 0;

    lastActivityRef.current = performance.now();

    const wake = () => {
      lastActivityRef.current = performance.now();
      if (sleepingRef.current) {
        emit({ type: 'wake' });
      }
    };

    const img = new window.Image();
    img.decoding = 'async';
    img.src = '/portrait.webp';
    img.onload = () => {
      if (disposed) return;
      const w = Math.floor(CANVAS_W / step);
      const h = Math.floor(CANVAS_H / step);
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d');
      if (!octx) return;
      octx.drawImage(img, 0, 0, w, h);
      const data = octx.getImageData(0, 0, w, h).data;

      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const i = (y * w + x) * 4;
          if ((data[i + 3] ?? 0) < 128) continue;
          const v = (data[i] ?? 0) / 255;
          const bucket = Math.min(BUCKETS - 1, Math.floor(v * BUCKETS));
          const X = x * step + 3;
          const Y = y * step + 3;
          dots.push({
            x: X,
            y: Y,
            px: X + (Math.random() - 0.5) * (calm ? 0 : 72),
            py: Y + (Math.random() - 0.5) * (calm ? 0 : 72),
            vx: 0,
            vy: 0,
            r: 1 + (isNarrow ? 2.5 : 2.3) * v,
            bucket,
            ch: GLYPHS[(x * 7 + y * 3) % GLYPHS.length] ?? '0',
            a: Math.min(1, (h - y) / 14),
          });
        }
      }
      setReady(true);
    };

    const drawStaticFrame = () => {
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.globalAlpha = moodRef.current === 'sleeping' ? 0.72 : 1;
      for (let i = 0; i < dots.length; i += 1) {
        const o = dots[i]!;
        ctx.fillStyle = BUCKET_COLORS[o.bucket]!;
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const onLocalMove = (e: PointerEvent) => {
      wake();
      if (calm) return;
      const rect = canvas.getBoundingClientRect();
      mx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
      my = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
      pointerActive = true;
    };
    const onLocalLeave = () => {
      mx = -999;
      my = -999;
      pointerActive = false;
    };

    const onGlobalPointerMove = (e: PointerEvent) => {
      wake();
      if (calm || e.pointerType !== 'mouse' || window.innerWidth < 1100) return;
      cursorNx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      cursorNy = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    };

    const onActivity = () => wake();

    canvas.addEventListener('pointermove', onLocalMove);
    canvas.addEventListener('pointerdown', onLocalMove);
    canvas.addEventListener('pointerleave', onLocalLeave);
    canvas.addEventListener('pointercancel', onLocalLeave);
    canvas.addEventListener('pointerup', onLocalLeave);

    window.addEventListener('pointermove', onGlobalPointerMove, { passive: true });
    window.addEventListener('pointerdown', onActivity, { passive: true });
    window.addEventListener('touchstart', onActivity, { passive: true });
    window.addEventListener('keydown', onActivity, { passive: true });
    window.addEventListener('scroll', onActivity, { passive: true });

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    io.observe(canvas);

    const sleepTimer = window.setInterval(() => {
      if (calm) return;
      const idleMs = performance.now() - lastActivityRef.current;
      if (idleMs >= IDLE_SLEEP_MS && !sleepingRef.current) {
        emit({ type: 'sleep' });
        cursorNx = 0;
        cursorNy = 0;
      }
    }, 1000);

    const bucketDots: Dot[][] = Array.from({ length: BUCKETS }, () => []);
    const redDots: Dot[] = [];
    const charDots: { dot: Dot; red: boolean }[] = [];
    const startTimeRef = { value: -1 };
    let drewStatic = false;

    const unsubscribe = subscribeToMasterTicker((timeSec) => {
      if (!visible || dots.length === 0) return;

      if (calm) {
        if (!drewStatic) {
          drewStatic = true;
          drawStaticFrame();
        }
        return;
      }

      if (startTimeRef.value < 0) startTimeRef.value = timeSec;
      const settling = timeSec - startTimeRef.value < 0.7;
      const curMood = moodRef.current;
      const p = getMoodParams(curMood);
      const isSleeping = curMood === 'sleeping';

      const minInterval =
        pointerActive || settling || curMood === 'surprised'
          ? 0.016
          : isSleeping
            ? 0.08
            : isNarrow
              ? 0.05
              : 0.033;
      if (timeSec - lastDrawTime < minInterval) return;
      lastDrawTime = timeSec;

      const targetNx = isSleeping ? 0 : cursorNx;
      const targetNy = isSleeping ? 0 : cursorNy;
      smoothNx += (targetNx - smoothNx) * 0.08;
      smoothNy += (targetNy - smoothNy) * 0.08;

      const shiftX = window.innerWidth >= 1100 ? smoothNx * 4.5 : 0;
      const shiftY = window.innerWidth >= 1100 ? smoothNy * 3.5 : 0;

      if (tiltRef.current && window.innerWidth >= 1100) {
        const rotY = smoothNx * 2.2;
        const rotX = -smoothNy * 1.8;
        tiltRef.current.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
      } else if (tiltRef.current) {
        tiltRef.current.style.transform = '';
      }

      const tMs = timeSec * 1000;
      const scan = (tMs / p.scanSpeed) % 800 - 130;

      for (let b = 0; b < BUCKETS; b += 1) bucketDots[b]!.length = 0;
      redDots.length = 0;
      charDots.length = 0;

      for (let i = 0; i < dots.length; i += 1) {
        const o = dots[i]!;
        let near = 0;
        let pushX = 0;
        let pushY = 0;

        if (pointerActive) {
          const dx = o.x - mx;
          const dy = o.y - my;
          const q = Math.hypot(dx, dy) || 1;
          near = Math.max(0, 1 - q / 90);
          if (near > 0) {
            pushX = (dx / q) * near * 22;
            pushY = (dy / q) * near * 22;
          }
        }

        const wave = Math.sin(tMs / p.waveSpeed + o.x / 60 + o.y / 45) * p.waveAmp;
        const springK = isSleeping ? 0.14 : curMood === 'surprised' ? 0.22 : 0.19;
        o.vx = (o.vx + (o.x + shiftX + pushX - o.px) * springK) * 0.72;
        o.vy = (o.vy + (o.y + shiftY + wave + pushY - o.py) * springK) * 0.72;
        o.px += o.vx;
        o.py += o.vy;

        const isAccent = near > 0.55 || (!isSleeping && Math.abs(o.y - scan) < 5);
        if (near > 0.35) {
          charDots.push({ dot: o, red: isAccent });
        } else if (isAccent) {
          redDots.push(o);
        } else {
          bucketDots[o.bucket]!.push(o);
        }
      }

      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.globalAlpha = p.alpha;

      for (let b = 0; b < BUCKETS; b += 1) {
        const list = bucketDots[b]!;
        if (list.length === 0) continue;
        ctx.fillStyle = BUCKET_COLORS[b]!;
        ctx.beginPath();
        for (let j = 0; j < list.length; j += 1) {
          const o = list[j]!;
          ctx.moveTo(o.px + o.r, o.py);
          ctx.arc(o.px, o.py, o.r, 0, Math.PI * 2);
        }
        ctx.fill();
      }

      if (redDots.length > 0) {
        ctx.fillStyle = p.scanColor;
        ctx.beginPath();
        for (let j = 0; j < redDots.length; j += 1) {
          const o = redDots[j]!;
          ctx.moveTo(o.px + o.r, o.py);
          ctx.arc(o.px, o.py, o.r, 0, Math.PI * 2);
        }
        ctx.fill();
      }

      if (charDots.length > 0) {
        ctx.font = 'bold 10px "Space Mono", monospace';
        for (let j = 0; j < charDots.length; j += 1) {
          const item = charDots[j]!;
          ctx.fillStyle = item.red ? p.scanColor : BUCKET_COLORS[item.dot.bucket]!;
          ctx.fillText(item.dot.ch, item.dot.px - 3, item.dot.py + 3);
        }
      }
      ctx.globalAlpha = 1;
    });

    return () => {
      disposed = true;
      window.clearInterval(sleepTimer);
      unsubscribe();
      io.disconnect();
      canvas.removeEventListener('pointermove', onLocalMove);
      canvas.removeEventListener('pointerdown', onLocalMove);
      canvas.removeEventListener('pointerleave', onLocalLeave);
      canvas.removeEventListener('pointercancel', onLocalLeave);
      canvas.removeEventListener('pointerup', onLocalLeave);
      window.removeEventListener('pointermove', onGlobalPointerMove);
      window.removeEventListener('pointerdown', onActivity);
      window.removeEventListener('touchstart', onActivity);
      window.removeEventListener('keydown', onActivity);
      window.removeEventListener('scroll', onActivity);
    };
  }, [emit]);

  const handleCompanionClick = () => {
    emit({ type: 'wake' });
    emit({ type: 'click' });
    setMenuOpen((prev) => !prev);
  };

  return (
    <div ref={wrapRef} className={styles.wrap}>
      {/* Mood ripple ring behind the portrait (zero face distortion) */}
      <AnimatePresence>
        {!prefersReducedMotion && pulseId > 0 && mood !== 'sleeping' && (
          <motion.span
            key={pulseId}
            className={styles.ripple}
            aria-hidden="true"
            style={{
              borderColor:
                mood === 'happy'
                  ? '#35f26a'
                  : mood === 'surprised'
                    ? '#ff2b24'
                    : 'rgba(236,233,225,0.45)',
            }}
            initial={{ scale: 0.72, opacity: 0.55 }}
            animate={{ scale: 1.32, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          />
        )}
      </AnimatePresence>

      <div ref={tiltRef} className={styles.tiltStage}>
        {!ready && (
          <Image
            src="/portrait.webp"
            alt="Portrait of Bhavik"
            width={CANVAS_W}
            height={CANVAS_H}
            sizes="(max-width: 767px) 96px, (max-width: 1099px) 124px, 216px"
            className={styles.fallbackImg}
          />
        )}
        <canvas
          ref={canvasRef}
          className={`${styles.canvas} ${className ?? ''}`.trim()}
          width={CANVAS_W}
          height={CANVAS_H}
          tabIndex={0}
          role="button"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-label="Desk companion. Click or press Enter to open menu."
          onClick={handleCompanionClick}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleCompanionClick();
            }
          }}
          style={{
            opacity: ready ? 1 : 0,
            position: ready ? 'relative' : 'absolute',
            inset: 0,
          }}
        />
      </div>

      {/* Companion action menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            role="menu"
            aria-label="Desk companion menu"
            className={styles.menu}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.16 }}
          >
            <button
              type="button"
              role="menuitem"
              className={styles.menuBtn}
              onClick={() => {
                setMenuOpen(false);
                startTour();
              }}
            >
              Show me around
            </button>
            <button
              type="button"
              role="menuitem"
              className={styles.menuBtn}
              onClick={() => {
                setMenuOpen(false);
                emit({ type: 'working_on' });
              }}
            >
              What are you working on?
            </button>
            <button
              type="button"
              role="menuitem"
              className={styles.menuBtn}
              onClick={() => {
                setMenuOpen(false);
                openResume();
              }}
            >
              Resume <span>PDF</span>
            </button>
            <button
              type="button"
              role="menuitem"
              className={styles.menuBtn}
              onClick={() => {
                setMenuOpen(false);
                emit({ type: 'say_hello' });
              }}
            >
              Say hello
            </button>
            <button
              type="button"
              role="menuitem"
              className={`${styles.menuBtn} ${styles.menuMute}`}
              onClick={() => {
                toggleMute();
                setMenuOpen(false);
              }}
            >
              <span>{muted ? 'Unmute' : 'Mute'}</span>
              <span>{muted ? 'OFF' : 'ON'}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sleep indicator */}
      <AnimatePresence>
        {mood === 'sleeping' && !cheering && (
          <motion.div
            className={styles.sleepBadge}
            aria-hidden="true"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <span>z</span>
            <span>z</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cheer badge & dot burst when a contact message succeeds */}
      <AnimatePresence>
        {cheering && (
          <>
            <motion.span
              className={styles.cheerBadge}
              aria-hidden="true"
              initial={{ opacity: 0, y: 6, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
            >
              Got it!
            </motion.span>
            {!prefersReducedMotion && (
              <div className={styles.burstLayer} aria-hidden="true">
                {CHEER_DOTS.map((d) => (
                  <motion.span
                    key={d.id}
                    className={styles.burstDot}
                    style={{ width: d.size, height: d.size, background: d.color }}
                    initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                    animate={{ x: d.tx, y: d.ty, opacity: 0, scale: 0.25 }}
                    transition={{
                      duration: 0.72,
                      delay: d.delay,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
