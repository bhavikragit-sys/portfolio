'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { PETS, getPetColor, type PetId } from '@/data/pets';
import { usePortfolioUi } from '@/components/interactive/ResumeContext';
import styles from './PetPreloader.module.scss';

const SESSION_KEY = 'portfolio_pet_booted';
const PET_STORAGE_KEY = 'portfolio_pet_id';
const RUN_MS = 960;
const FINISH_MS = 180;
const TOTAL_MS = RUN_MS + FINISH_MS; // ~1.14s total
const MAX_WAIT_MS = 1800;

export function PetPreloader() {
  const pathname = usePathname();
  const isHome = pathname === '/';
  const { markLoaderDone } = usePortfolioUi();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const readoutRef = useRef<HTMLElement>(null);
  const [phase, setPhase] = useState<'boot' | 'reduced' | 'quick' | 'exiting' | 'gone'>('boot');

  useEffect(() => {
    if (!isHome || phase !== 'boot') return;
    if (document.documentElement.dataset.booted === '1') return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isHome, phase]);

  useEffect(() => {
    if (!isHome) {
      markLoaderDone();
      return;
    }
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let alreadyBooted = document.documentElement.dataset.booted === '1';
    if (!alreadyBooted) {
      try {
        alreadyBooted = window.sessionStorage.getItem(SESSION_KEY) === '1';
      } catch {
        alreadyBooted = false;
      }
    }

    // Subsequent refreshes in the same tab: skip immediately with zero flash
    if (alreadyBooted) {
      document.documentElement.dataset.booted = '1';
      const t1 = window.setTimeout(() => {
        setPhase('gone');
        markLoaderDone();
      }, 0);
      return () => {
        window.clearTimeout(t1);
      };
    }

    try {
      window.sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // ignore storage errors
    }

    // Pick visitor's last-used pet from localStorage (fallback: cat)
    let chosen: PetId = 'cat';
    try {
      const saved = window.localStorage.getItem(PET_STORAGE_KEY) as PetId | null;
      if (saved && saved in PETS) chosen = saved;
    } catch {
      chosen = 'cat';
    }
    const pet = PETS[chosen];
    const runFrames = pet.frames.chase.length > 0 ? pet.frames.chase : pet.frames.walk;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const W = 380;
    const H = 96;
    const TRACK_L = 16;
    const TRACK_R = W - 20;
    const BASELINE_Y = 70;
    const PX = 3;

    const drawSprite = (frame: readonly string[], drawX: number, baselineY: number, hopY: number) => {
      if (!ctx || frame.length === 0) return;
      let lastSolid = frame.length - 1;
      for (let r = frame.length - 1; r >= 0; r -= 1) {
        if (/[a-z]/i.test(frame[r] ?? '')) {
          lastSolid = r;
          break;
        }
      }
      const startY = Math.round(baselineY - (lastSolid + 1) * PX + hopY);
      const startX = Math.round(drawX);
      for (let r = 0; r < frame.length; r += 1) {
        const row = frame[r];
        if (!row) continue;
        for (let c = 0; c < row.length; c += 1) {
          const ch = row[c] ?? '.';
          if (ch === '.') continue;
          ctx.fillStyle = getPetColor(chosen, ch);
          ctx.fillRect(startX + c * PX, startY + r * PX, PX, PX);
        }
      }
    };

    const drawTrackAndMarker = (fillX: number, scanProgress = -1) => {
      if (!ctx) return;
      // Faint dashed baseline
      ctx.save();
      ctx.strokeStyle = 'rgba(236, 233, 225, 0.2)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(TRACK_L, BASELINE_Y);
      ctx.lineTo(TRACK_R, BASELINE_Y);
      ctx.stroke();
      ctx.restore();

      // Solid red filled track laid behind the pet
      const clampedFill = Math.max(TRACK_L, Math.min(TRACK_R, fillX));
      ctx.fillStyle = '#ff2b24';
      ctx.fillRect(TRACK_L, BASELINE_Y - 1, Math.round(clampedFill - TRACK_L), 2);

      // Finish marker square
      ctx.fillStyle = scanProgress >= 0 && chosen === 'bot' ? '#22d3ee' : '#ff2b24';
      ctx.fillRect(TRACK_R - 4, BASELINE_Y - 4, 8, 8);

      // BOT cyan scan pulse on finish
      if (scanProgress >= 0 && chosen === 'bot') {
        const r = 6 + scanProgress * 20;
        const alpha = Math.max(0, 1 - scanProgress);
        ctx.save();
        ctx.strokeStyle = `rgba(34, 211, 238, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(
          Math.round(TRACK_R - r),
          Math.round(BASELINE_Y - r),
          Math.round(r * 2),
          Math.round(r * 2)
        );
        ctx.restore();
      }
    };

    // Reduced motion: show completed grid + still pet at 100%, then fade smoothly out
    if (calm) {
      const t0 = window.setTimeout(() => {
        setPhase('reduced');
        if (gridRef.current) gridRef.current.style.clipPath = 'inset(0 0% 0 0)';
        if (readoutRef.current) readoutRef.current.textContent = '100%';
        if (ctx) {
          ctx.clearRect(0, 0, W, H);
          drawTrackAndMarker(TRACK_R);
          const idleFrame = pet.frames.idle[0];
          if (idleFrame) drawSprite(idleFrame, TRACK_R - pet.width * PX, BASELINE_Y - 2, 0);
        }
      }, 0);
      const t1 = window.setTimeout(() => setPhase('exiting'), 220);
      const t2 = window.setTimeout(() => {
        setPhase('gone');
        markLoaderDone();
      }, 500);
      return () => {
        window.clearTimeout(t0);
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }

    const start = performance.now();
    let fontsReady = false;
    void document.fonts.ready.then(() => {
      fontsReady = true;
    });

    let rafId = 0;
    let exitTimer = 0;
    let finished = false;
    let lastPct = -1;

    const triggerExit = () => {
      if (finished) return;
      finished = true;
      setPhase('exiting');
      exitTimer = window.setTimeout(() => {
        setPhase('gone');
        markLoaderDone();
      }, 300);
    };

    // Hard failsafe outside rAF so mobile browsers never get stuck
    const failsafeTimer = window.setTimeout(triggerExit, MAX_WAIT_MS);

    const draw = (now: number) => {
      const elapsed = now - start;
      const runT = Math.min(1, elapsed / RUN_MS);
      const inFinish = elapsed >= RUN_MS;
      const finishT = inFinish ? Math.min(1, (elapsed - RUN_MS) / FINISH_MS) : 0;

      const pct = Math.round(runT * 100);
      if (pct !== lastPct) {
        lastPct = pct;
        if (readoutRef.current) readoutRef.current.textContent = `${pct}%`;
      }

      // Lay down drafting-grid tiles seamlessly behind the running pet
      if (gridRef.current) {
        const rightInset = Math.max(0, 100 - runT * 100);
        gridRef.current.style.clipPath = `inset(0 ${rightInset.toFixed(2)}% 0 0)`;
      }

      if (ctx) {
        ctx.clearRect(0, 0, W, H);
        const petW = pet.width * PX;
        const maxPetX = TRACK_R - petW - 4;
        const petX = TRACK_L + runT * (maxPetX - TRACK_L);
        const fillX = petX + petW * 0.72;

        drawTrackAndMarker(inFinish ? TRACK_R : fillX, inFinish ? finishT : -1);

        let hopY = 0;
        let frame: readonly string[] | undefined;

        if (inFinish) {
          // Personal pet-specific finish (~180ms at 100%)
          if (chosen === 'cat') {
            hopY = -Math.sin(finishT * Math.PI) * 14;
            frame = pet.frames.happy[0] ?? pet.frames.idle[0];
          } else if (chosen === 'bun') {
            hopY = -Math.sin(finishT * Math.PI) * 18;
            frame = pet.frames.happy[0] ?? pet.frames.idle[0];
          } else {
            frame = pet.frames.happy[0] ?? pet.frames.idle[0];
          }
          if (frame) {
            const targetX = chosen === 'bot' ? maxPetX : maxPetX + 6 * finishT;
            drawSprite(frame, targetX, BASELINE_Y - 2, hopY);
          }
        } else {
          if (pet.hopWalk) {
            hopY = -Math.abs(Math.sin(elapsed * 0.016)) * 8;
          }
          const frameIdx = Math.floor(elapsed / 100) % runFrames.length;
          frame = runFrames[frameIdx] ?? pet.frames.idle[0];
          if (frame) {
            drawSprite(frame, petX, BASELINE_Y - 2, hopY);
          }
        }
      }

      if ((elapsed >= TOTAL_MS && fontsReady) || elapsed >= MAX_WAIT_MS) {
        triggerExit();
        return;
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.clearTimeout(failsafeTimer);
      window.clearTimeout(exitTimer);
      window.cancelAnimationFrame(rafId);
    };
  }, [isHome, markLoaderDone]);

  if (!isHome || phase === 'gone') return null;

  return (
    <div
      data-preloader="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        backgroundColor: '#0a0a0a',
      }}
      className={`${styles.overlay} ${
        phase === 'exiting'
          ? styles.exiting
          : phase === 'quick'
          ? styles.quickFade
          : ''
      }`}
      aria-hidden="true"
    >
      <div ref={gridRef} className={styles.gridLayer} />

      {phase !== 'quick' && (
        <div className={styles.stage}>
          <canvas
            ref={canvasRef}
            width={380}
            height={96}
            className={styles.track}
          />
          <div className={styles.readout}>
            BOOT.SYS · <strong ref={readoutRef}>0%</strong>
          </div>
        </div>
      )}
    </div>
  );
}
