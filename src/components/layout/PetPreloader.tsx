'use client';

import { useEffect, useRef, useState } from 'react';
import { PETS, type PetId } from '@/data/pets';
import { usePortfolioUi } from '@/components/interactive/ResumeContext';
import styles from './PetPreloader.module.scss';

const SESSION_KEY = 'portfolio_pet_booted';
const PET_STORAGE_KEY = 'portfolio_pet_id';
const MIN_RUN_MS = 1050;
const MAX_WAIT_MS = 2000;

const PIXEL_COLORS: Record<string, string> = {
  r: '#ff2b24',
  d: '#a81a15',
  k: '#ff6e68',
  w: '#ece9e1',
  g: '#35f26a',
};

interface TrailDot {
  x: number;
  y: number;
  bornAt: number;
}

export function PetPreloader() {
  const { markLoaderDone } = usePortfolioUi();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<'boot' | 'quick' | 'exiting' | 'gone'>('boot');

  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let alreadyBooted = false;
    try {
      alreadyBooted = window.sessionStorage.getItem(SESSION_KEY) === '1';
    } catch {
      alreadyBooted = false;
    }

    // Subsequent refreshes in the same tab or reduced-motion: quick 0.15s fade
    if (calm || alreadyBooted) {
      const t1 = window.setTimeout(() => setPhase('quick'), 0);
      const t2 = window.setTimeout(() => {
        setPhase('gone');
        markLoaderDone();
      }, 170);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }

    try {
      window.sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // ignore storage errors
    }

    // Pick visitor's saved pet from localStorage (fallback: cat)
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
    const BASELINE_Y = 72;
    const PX = 4; // Crisp 4px sprite pixel blocks

    const start = performance.now();
    let fontsReady = false;
    void document.fonts.ready.then(() => {
      fontsReady = true;
    });

    const trails: TrailDot[] = [];
    let lastTrailAt = 0;
    let rafId = 0;
    let finished = false;

    const triggerExit = () => {
      if (finished) return;
      finished = true;
      setPhase('exiting');
      window.setTimeout(() => {
        setPhase('gone');
        markLoaderDone();
      }, 400);
    };

    // Hard failsafe outside rAF so mobile browsers can never stay stuck on black
    const failsafeTimer = window.setTimeout(triggerExit, MAX_WAIT_MS);

    const draw = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / MIN_RUN_MS);

      if (ctx) {
        ctx.clearRect(0, 0, W, H);

        // Subtle 1px dashed horizontal baseline across track
        ctx.save();
        ctx.strokeStyle = 'rgba(236, 233, 225, 0.24)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(12, BASELINE_Y);
        ctx.lineTo(W - 12, BASELINE_Y);
        ctx.stroke();
        ctx.restore();

        // Pet starts visibly at the left edge of the track and runs right
        const petH = pet.height * PX;
        const x = 12 + t * (W - 20);

        // One crisp micro-hop near the right side of the track
        let hopY = 0;
        if (t > 0.72 && t < 0.94) {
          const hp = (t - 0.72) / 0.22;
          hopY = -Math.sin(hp * Math.PI) * 16;
        } else if (pet.hopWalk) {
          hopY = -Math.abs(Math.sin(elapsed * 0.015)) * 7;
        }

        // Drop a subtle 6x6px red/orange pixel trail behind each step
        if (now - lastTrailAt > 48 && x > 8 && x < W - 18) {
          lastTrailAt = now;
          trails.push({ x: x + 2, y: BASELINE_Y - 6, bornAt: now });
        }

        for (let i = trails.length - 1; i >= 0; i -= 1) {
          const dot = trails[i]!;
          const age = now - dot.bornAt;
          if (age > 420) {
            trails.splice(i, 1);
            continue;
          }
          const alpha = (1 - age / 420) * 0.78;
          ctx.fillStyle = age < 140 ? `rgba(255, 43, 36, ${alpha.toFixed(3)})` : `rgba(255, 79, 36, ${(alpha * 0.7).toFixed(3)})`;
          ctx.fillRect(Math.round(dot.x), Math.round(dot.y), 6, 6);
        }

        // Draw crisp pixel pet sprite frame
        if (runFrames.length > 0) {
          const frameIdx = Math.floor(elapsed / 95) % runFrames.length;
          const frame = runFrames[frameIdx];
          if (frame) {
            const drawY = Math.round(BASELINE_Y - petH + hopY);
            const drawX = Math.round(x);

            for (let r = 0; r < frame.length; r += 1) {
              const row = frame[r];
              if (!row) continue;
              for (let c = 0; c < row.length; c += 1) {
                const ch = row[c] ?? '.';
                if (ch === '.') continue;
                ctx.fillStyle = PIXEL_COLORS[ch] ?? '#ff2b24';
                ctx.fillRect(drawX + c * PX, drawY + r * PX, PX, PX);
              }
            }
          }
        }
      }

      if ((elapsed >= MIN_RUN_MS && fontsReady) || elapsed >= MAX_WAIT_MS) {
        triggerExit();
        return;
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.clearTimeout(failsafeTimer);
      window.cancelAnimationFrame(rafId);
    };
  }, [markLoaderDone]);

  if (phase === 'gone') return null;

  return (
    <div
      className={`${styles.overlay} ${
        phase === 'exiting'
          ? styles.exiting
          : phase === 'quick'
            ? styles.quickFade
            : ''
      }`}
      aria-hidden="true"
    >
      {phase !== 'quick' && (
        <canvas
          ref={canvasRef}
          width={380}
          height={96}
          className={styles.track}
        />
      )}
    </div>
  );
}
