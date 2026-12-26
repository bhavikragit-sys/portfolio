'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { PETS, getPetColor } from '@/data/pets';
import { drawDraftingBackdrop, readBestScore, writeBestScore } from './types';
import {
  playCatch,
  playDoubleJump,
  playJump,
  playLevelUp,
  playMiss,
  playStomp,
} from './sfx';
import styles from './PlaygroundModal.module.scss';

const W = 640;
const H = 400;
const GROUND_Y = 326;
const GRAVITY = 1380;

interface Obstacle {
  x: number;
  w: number;
  h: number;
  kind: 'spike' | 'drone';
  y: number;
}
interface DataBit {
  x: number;
  y: number;
  taken: boolean;
}
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

export function BunHopGame({ onBestChange }: { onBestChange: (best: number) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onBestRef = useRef(onBestChange);
  const [hud, setHud] = useState({ score: 0, best: 0, dist: 0, tier: 'GRID 01' });
  const [status, setStatus] = useState<'playing' | 'paused' | 'over'>('playing');
  const [isTouch, setIsTouch] = useState(false);

  const statusRef = useRef<'playing' | 'paused' | 'over'>('playing');
  const restartRef = useRef<() => void>(() => {});

  useEffect(() => {
    onBestRef.current = onBestChange;
  }, [onBestChange]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px), (pointer: coarse)');
    const sync = () => setIsTouch(mq.matches);
    const t = window.setTimeout(sync, 0);
    mq.addEventListener('change', sync);
    return () => {
      window.clearTimeout(t);
      mq.removeEventListener('change', sync);
    };
  }, []);

  const handleRestart = useCallback(() => restartRef.current(), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const bunPet = PETS.bun;
    const runFrames = bunPet.frames.chase.length > 0 ? bunPet.frames.chase : bunPet.frames.walk;

    let best = readBestScore('bun');
    let score = 0;
    let dist = 0;
    let tierIndex = 0;
    let tierFlash = 0;
    let trackOffset = 0;
    let animTime = 0;
    let shake = 0;

    let bunY = GROUND_Y;
    let bunVy = 0;
    let jumpsLeft = 2;
    let ducking = false;
    let obsCd = 1.1;
    let bitCd = 1.6;

    let obstacles: Obstacle[] = [];
    let bits: DataBit[] = [];
    let particles: Particle[] = [];

    const tierLabel = () =>
      tierIndex >= 2 ? 'TURBO' : tierIndex === 1 ? 'OVERCLOCK' : 'GRID 01';

    const syncHud = () => {
      if (score > best) {
        best = writeBestScore('bun', score);
        onBestRef.current(best);
      }
      setHud({ score, best, dist: Math.floor(dist), tier: tierLabel() });
    };

    const burst = (x: number, y: number, color: string, count = 10) => {
      for (let i = 0; i < count; i += 1) {
        particles.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 160,
          vy: -30 - Math.random() * 120,
          life: 0.3 + Math.random() * 0.2,
          color,
        });
      }
    };

    const doJump = () => {
      if (statusRef.current !== 'playing') return;
      if (jumpsLeft === 2) {
        bunVy = -510;
        jumpsLeft = 1;
        playJump();
        burst(116, bunY, '#fecdd3', 6);
      } else if (jumpsLeft === 1) {
        bunVy = -450;
        jumpsLeft = 0;
        playDoubleJump();
        burst(116, bunY, '#fda4af', 8);
      }
    };

    const doFastFall = () => {
      if (bunY < GROUND_Y - 2) {
        bunVy = Math.max(bunVy, 680);
        playStomp();
      }
    };

    const resetAll = () => {
      score = 0;
      dist = 0;
      tierIndex = 0;
      tierFlash = 0;
      bunY = GROUND_Y;
      bunVy = 0;
      jumpsLeft = 2;
      ducking = false;
      obsCd = 1.1;
      bitCd = 1.4;
      obstacles = [];
      bits = [];
      particles = [];
      statusRef.current = 'playing';
      setStatus('playing');
      syncHud();
    };

    restartRef.current = resetAll;
    resetAll();

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
      const lower = e.key.toLowerCase();

      if (lower === 'p' && !e.repeat) {
        if (statusRef.current !== 'over') {
          const next = statusRef.current === 'paused' ? 'playing' : 'paused';
          statusRef.current = next;
          setStatus(next);
        }
        return;
      }
      if (lower === 'r' && !e.repeat) {
        if (statusRef.current !== 'playing' || e.shiftKey) resetAll();
        return;
      }
      if ((e.key === ' ' || lower === 'arrowup' || lower === 'w') && !e.repeat) {
        doJump();
      }
      if (lower === 'arrowdown' || lower === 's') {
        ducking = true;
        if (!e.repeat) doFastFall();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const lower = e.key.toLowerCase();
      if (lower === 'arrowdown' || lower === 's') ducking = false;
    };

    // Touch tap = jump/double-jump, swipe down = duck/fast-fall
    let touchY = 0;
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'touch' && e.button !== 0) return;
      if (statusRef.current !== 'playing') return;
      touchY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.buttons === 0 && e.pointerType !== 'touch') return;
      if (e.clientY - touchY > 30) {
        ducking = true;
        doFastFall();
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      if (statusRef.current !== 'playing') return;
      if (e.clientY - touchY <= 24) doJump();
      ducking = false;
    };

    const clearInput = () => {
      ducking = false;
    };

    const autoPause = () => {
      clearInput();
      if (statusRef.current === 'playing') {
        statusRef.current = 'paused';
        setStatus('paused');
      }
    };

    const onVisibility = () => {
      if (document.hidden) autoPause();
    };
    const onTouchMovePrevent = (e: TouchEvent) => {
      e.preventDefault();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', autoPause);
    document.addEventListener('visibilitychange', onVisibility);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('touchmove', onTouchMovePrevent, { passive: false });

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      if (statusRef.current === 'playing' && !document.hidden) {
        animTime += dt;
        const speed = Math.min(480, 265 + dist * 0.12 + tierIndex * 38);
        trackOffset = (trackOffset + speed * dt) % 20;
        dist += (speed * dt) / 20;
        score += Math.round(dt * 12);

        const nextTier = Math.min(2, Math.floor(dist / 500));
        if (nextTier > tierIndex) {
          tierIndex = nextTier;
          tierFlash = 1.2;
          playLevelUp();
        }
        tierFlash = Math.max(0, tierFlash - dt);

        // Physics
        bunVy += GRAVITY * dt;
        bunY += bunVy * dt;
        if (bunY >= GROUND_Y) {
          if (bunVy > 480) {
            shake = 2.2;
            burst(116, GROUND_Y, '#fecdd3', 7);
          }
          bunY = GROUND_Y;
          bunVy = 0;
          jumpsLeft = 2;
        }

        // Spawn obstacles
        obsCd -= dt;
        if (obsCd <= 0) {
          const isDrone = Math.random() < 0.36 && dist > 80;
          if (isDrone) {
            obstacles.push({
              x: W + 30,
              w: 36,
              h: 20,
              kind: 'drone',
              y: GROUND_Y - 46,
            });
          } else {
            const h = 28 + Math.random() * 14;
            obstacles.push({
              x: W + 30,
              w: 28,
              h,
              kind: 'spike',
              y: GROUND_Y - h,
            });
          }
          obsCd = Math.max(0.85, 1.55 - tierIndex * 0.22) + Math.random() * 0.45;
        }

        // Spawn pixel data-bits
        bitCd -= dt;
        if (bitCd <= 0) {
          bits.push({
            x: W + 24,
            y: Math.random() < 0.5 ? GROUND_Y - 24 : GROUND_Y - 78,
            taken: false,
          });
          bitCd = 1.2 + Math.random() * 1.1;
        }

        const bunH = ducking && bunY >= GROUND_Y - 2 ? 18 : 30;
        const bunBox = { l: 102, r: 128, t: bunY - bunH, b: bunY };

        for (let i = obstacles.length - 1; i >= 0; i -= 1) {
          const o = obstacles[i]!;
          o.x -= speed * dt;
          if (o.x + o.w < -20) {
            obstacles.splice(i, 1);
            continue;
          }
          if (
            bunBox.r > o.x + 4 &&
            bunBox.l < o.x + o.w - 4 &&
            bunBox.b > o.y + 4 &&
            bunBox.t < o.y + o.h - 2
          ) {
            shake = 4.5;
            playMiss();
            burst(116, bunY - 14, '#ff2b24', 18);
            statusRef.current = 'over';
            setStatus('over');
            syncHud();
          }
        }

        for (let i = bits.length - 1; i >= 0; i -= 1) {
          const b = bits[i]!;
          b.x -= speed * dt;
          if (b.x < -20 || b.taken) {
            bits.splice(i, 1);
            continue;
          }
          if (Math.abs(b.x - 115) < 20 && Math.abs(b.y - (bunY - bunH / 2)) < 22) {
            b.taken = true;
            score += 50;
            playCatch(2);
            burst(b.x, b.y, '#35f26a', 8);
          }
        }

        syncHud();
      }

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const pt = particles[i]!;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 320 * dt;
        pt.life -= dt;
        if (pt.life <= 0) particles.splice(i, 1);
      }
      shake = Math.max(0, shake - dt * 18);

      ctx.save();
      if (shake > 0.1) {
        ctx.translate(
          (Math.random() - 0.5) * shake * 2,
          (Math.random() - 0.5) * shake * 2
        );
      }

      drawDraftingBackdrop(ctx, W, H);

      // Scrolling ground hairline + ticks aligned to 20px grid
      ctx.fillStyle = tierFlash > 0 ? '#fda4af' : 'rgba(236, 233, 225, 0.42)';
      ctx.fillRect(0, GROUND_Y, W, 1);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      for (let x = -trackOffset; x < W; x += 20) {
        ctx.fillRect(x, GROUND_Y + 1, 1, 6);
      }

      // Data-bits
      for (const b of bits) {
        ctx.fillStyle = '#35f26a';
        ctx.fillRect(b.x - 4, b.y - 4, 8, 8);
        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(b.x - 1, b.y - 1, 2, 2);
      }

      // Obstacles
      ctx.font = '700 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      for (const o of obstacles) {
        if (o.kind === 'spike') {
          ctx.fillStyle = '#0a0a0a';
          ctx.fillRect(o.x, o.y, o.w, o.h);
          ctx.strokeStyle = '#ff2b24';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(o.x + 0.5, o.y + 0.5, o.w - 1, o.h - 1);
          ctx.fillStyle = '#fbbf24';
          ctx.fillText('404', o.x + o.w / 2, o.y + o.h / 2 + 3);
        } else {
          ctx.fillStyle = '#0a0a0a';
          ctx.fillRect(o.x, o.y, o.w, o.h);
          ctx.strokeStyle = '#22d3ee';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(o.x + 0.5, o.y + 0.5, o.w - 1, o.h - 1);
          ctx.fillStyle = '#22d3ee';
          ctx.fillRect(o.x + 6, o.y + 8, 24, 3);
        }
      }

      // BUN sprite (signature #ece9e1 / #35f26a / #fb7185 palette)
      if (runFrames.length > 0) {
        const frame = runFrames[Math.floor(animTime * 11) % runFrames.length]!;
        const px = 3;
        const squashY = ducking && bunY >= GROUND_Y - 2 ? 0.62 : 1;
        const fh = frame.length * px * squashY;
        const ox = 100;
        const oy = bunY - fh;
        for (let r = 0; r < frame.length; r += 1) {
          const row = frame[r]!;
          for (let c = 0; c < row.length; c += 1) {
            const ch = row[c] ?? '.';
            if (ch === '.') continue;
            ctx.fillStyle = getPetColor('bun', ch);
            ctx.fillRect(
              ox + c * px,
              oy + r * px * squashY,
              px,
              Math.max(1.5, px * squashY)
            );
          }
        }
      }

      // Tier flash
      if (tierFlash > 0) {
        ctx.font = '700 12px "JetBrains Mono", monospace';
        ctx.fillStyle = `rgba(253, 164, 175, ${Math.min(1, tierFlash).toFixed(2)})`;
        ctx.fillText(tierLabel(), W / 2, 32);
      }

      // Particles
      for (const pt of particles) {
        ctx.globalAlpha = Math.max(0, pt.life / 0.5);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x, pt.y, 3, 3);
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', autoPause);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('touchmove', onTouchMovePrevent);
    };
  }, []);

  return (
    <div className={styles.gameShell}>
      <div className={styles.hud}>
        <div className={styles.hudGroup}>
          <span className={styles.hudItem}>
            SCORE<strong>{String(hud.score).padStart(5, '0')}</strong>
          </span>
          <span className={`${styles.hudItem} ${styles.hudGreen}`}>
            BEST<strong>{String(hud.best).padStart(5, '0')}</strong>
          </span>
        </div>
        <div className={styles.hudGroup}>
          <span className={styles.hudItem}>
            DIST<strong>{hud.dist}m</strong>
          </span>
          <span className={`${styles.hudItem} ${styles.hudGreen}`}>
            {hud.tier}
          </span>
        </div>
      </div>

      <div className={styles.canvasWrap}>
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          style={{ touchAction: 'none', overscrollBehavior: 'contain' }}
          tabIndex={0}
        />
        {status !== 'playing' && (
          <div className={styles.overlayMsg}>
            <div className={styles.overlayTitle}>
              {status === 'paused' ? 'PAUSED' : 'TRIPPED'}
            </div>
            <div className={styles.overlaySub}>
              {status === 'paused'
                ? 'Press P to resume · Shift+R to restart'
                : `SCORE ${hud.score} · BEST ${hud.best} · DIST ${hud.dist}m`}
            </div>
            <button
              type="button"
              className={styles.playBtn}
              onClick={() => {
                if (status === 'paused') {
                  statusRef.current = 'playing';
                  setStatus('playing');
                } else {
                  handleRestart();
                }
              }}
            >
              {status === 'paused' ? 'RESUME' : 'RETRY'}
            </button>
          </div>
        )}
      </div>

      <div className={styles.legend}>
        <span>
          {isTouch
            ? 'TAP JUMP (×2) · SWIPE ↓ DUCK / STOMP'
            : 'SPACE / ↑ JUMP (×2) · ↓ DUCK / STOMP · P PAUSE'}
        </span>
        {status !== 'over' && (
          <button
            type="button"
            className={styles.pauseBtn}
            onClick={() => {
              const next = statusRef.current === 'paused' ? 'playing' : 'paused';
              statusRef.current = next;
              setStatus(next);
            }}
          >
            {status === 'paused' ? 'RESUME' : 'PAUSE'}
          </button>
        )}
      </div>
    </div>
  );
}
