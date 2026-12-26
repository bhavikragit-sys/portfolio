'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { PETS, getPetColor } from '@/data/pets';
import { drawDraftingBackdrop, readBestScore, writeBestScore } from './types';
import {
  playCatch,
  playExplosion,
  playKey,
  playMiss,
  playZoomies,
} from './sfx';
import styles from './PlaygroundModal.module.scss';

const W = 640;
const H = 400;

interface Drone {
  x: number;
  y: number;
  vx: number;
  vy: number;
}
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

export function CatPounceGame({ onBestChange }: { onBestChange: (best: number) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onBestRef = useRef(onBestChange);
  const [hud, setHud] = useState({ score: 0, best: 0, combo: 0, lives: 3, zoomies: false });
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

    const catPet = PETS.cat;
    const catFrames = catPet.frames.chase.length > 0 ? catPet.frames.chase : catPet.frames.walk;

    let best = readBestScore('cat');
    let score = 0;
    let combo = 0;
    let catches = 0;
    let lives = 3;
    let invuln = 0;

    let cx = W / 2;
    let cy = H / 2;
    let cvx = 0;
    let cvy = 0;
    let facing: 1 | -1 = 1;
    let pounceCd = 0;
    let pounceTimer = 0;
    let zoomiesTimer = 0;
    let shake = 0;
    let animTime = 0;

    let target = { x: 180, y: 140, timer: 4.5, maxTimer: 4.5, pauseCd: 0.9, dir: 1 as 1 | -1 };
    let catnip: { x: number; y: number; active: boolean; life: number } = {
      x: 320,
      y: 200,
      active: false,
      life: 0,
    };
    let drones: Drone[] = [];
    let particles: Particle[] = [];
    const held = new Set<string>();
    let touchTarget: { x: number; y: number } | null = null;

    const syncHud = () => {
      if (score > best) {
        best = writeBestScore('cat', score);
        onBestRef.current(best);
      }
      setHud({ score, best, combo, lives, zoomies: zoomiesTimer > 0 });
    };

    const spawnTarget = () => {
      const margin = 48;
      const nx = margin + Math.random() * (W - margin * 2);
      target = {
        x: nx,
        y: margin + Math.random() * (H - margin * 2),
        timer: Math.max(2.6, 4.8 - catches * 0.08),
        maxTimer: Math.max(2.6, 4.8 - catches * 0.08),
        pauseCd: 0.7 + Math.random() * 0.7,
        dir: nx >= cx ? 1 : -1,
      };
    };

    const spawnDrone = () => {
      const edge = Math.floor(Math.random() * 4);
      const x = edge === 0 ? 40 : edge === 1 ? W - 40 : 80 + Math.random() * (W - 160);
      const y = edge === 2 ? 40 : edge === 3 ? H - 40 : 80 + Math.random() * (H - 160);
      const spd = 72 + Math.min(80, drones.length * 16);
      const ang = Math.random() * Math.PI * 2;
      drones.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd });
    };

    const burst = (x: number, y: number, color: string, count = 12) => {
      for (let i = 0; i < count; i += 1) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const spd = 45 + Math.random() * 120;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.35 + Math.random() * 0.2,
          color,
        });
      }
    };

    const triggerPounce = (dirX: number, dirY: number) => {
      if (pounceCd > 0) return;
      const len = Math.hypot(dirX, dirY) || 1;
      const power = zoomiesTimer > 0 ? 520 : 420;
      cvx = (dirX / len) * power;
      cvy = (dirY / len) * power;
      if (Math.abs(dirX) > 0.1) facing = dirX >= 0 ? 1 : -1;
      pounceCd = zoomiesTimer > 0 ? 0.24 : 0.42;
      pounceTimer = 0.18;
      playKey();
      burst(cx, cy, '#fbbf24', 5);
    };

    const resetAll = () => {
      score = 0;
      combo = 0;
      catches = 0;
      lives = 3;
      invuln = 0;
      cx = W / 2;
      cy = H / 2;
      cvx = 0;
      cvy = 0;
      facing = 1;
      pounceCd = 0;
      pounceTimer = 0;
      zoomiesTimer = 0;
      drones = [];
      particles = [];
      catnip = { x: 0, y: 0, active: false, life: 0 };
      held.clear();
      touchTarget = null;
      spawnTarget();
      statusRef.current = 'playing';
      setStatus('playing');
      syncHud();
    };

    restartRef.current = resetAll;
    resetAll();

    const clearHeld = () => {
      held.clear();
      touchTarget = null;
    };

    const autoPause = () => {
      clearHeld();
      if (statusRef.current === 'playing') {
        statusRef.current = 'paused';
        setStatus('paused');
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) {
        e.preventDefault();
      }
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
      if (lower === 'arrowleft' || lower === 'a') held.add('left');
      if (lower === 'arrowright' || lower === 'd') held.add('right');
      if (lower === 'arrowup' || lower === 'w') held.add('up');
      if (lower === 'arrowdown' || lower === 's') held.add('down');
      if (e.key === ' ' && !e.repeat && statusRef.current === 'playing') {
        const dx = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
        const dy = (held.has('down') ? 1 : 0) - (held.has('up') ? 1 : 0);
        if (dx !== 0 || dy !== 0) triggerPounce(dx, dy);
        else triggerPounce(target.x - cx, target.y - cy);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const lower = e.key.toLowerCase();
      if (lower === 'arrowleft' || lower === 'a') held.delete('left');
      if (lower === 'arrowright' || lower === 'd') held.delete('right');
      if (lower === 'arrowup' || lower === 'w') held.delete('up');
      if (lower === 'arrowdown' || lower === 's') held.delete('down');
    };

    const mapTouch = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      touchTarget = {
        x: ((clientX - rect.left) / rect.width) * W,
        y: ((clientY - rect.top) / rect.height) * H,
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'touch' && e.button !== 0) return;
      if (statusRef.current !== 'playing') return;
      canvas.setPointerCapture?.(e.pointerId);
      mapTouch(e.clientX, e.clientY);
      if (touchTarget) triggerPounce(touchTarget.x - cx, touchTarget.y - cy);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!touchTarget) return;
      mapTouch(e.clientX, e.clientY);
    };
    const onPointerUp = () => {
      touchTarget = null;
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
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('touchmove', onTouchMovePrevent, { passive: false });

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      if (statusRef.current === 'playing' && !document.hidden) {
        animTime += dt;
        pounceCd = Math.max(0, pounceCd - dt);
        pounceTimer = Math.max(0, pounceTimer - dt);
        invuln = Math.max(0, invuln - dt);
        const wasZoomies = zoomiesTimer > 0;
        zoomiesTimer = Math.max(0, zoomiesTimer - dt);
        if (wasZoomies && zoomiesTimer === 0) syncHud();

        const moveSpd = zoomiesTimer > 0 ? 330 : 215;
        let ax = 0;
        let ay = 0;
        if (touchTarget) {
          const dx = touchTarget.x - cx;
          const dy = touchTarget.y - cy;
          const dist = Math.hypot(dx, dy);
          if (dist > 10) {
            ax = dx / dist;
            ay = dy / dist;
          }
        } else {
          ax = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
          ay = (held.has('down') ? 1 : 0) - (held.has('up') ? 1 : 0);
        }

        if (ax !== 0 || ay !== 0) {
          const len = Math.hypot(ax, ay);
          if (pounceTimer <= 0) {
            cvx += ((ax / len) * moveSpd - cvx) * Math.min(1, dt * 11);
            cvy += ((ay / len) * moveSpd - cvy) * Math.min(1, dt * 11);
          }
          if (Math.abs(ax) > 0.05) facing = ax > 0 ? 1 : -1;
        } else if (pounceTimer <= 0) {
          cvx *= 0.84;
          cvy *= 0.84;
        }

        cx = Math.max(24, Math.min(W - 24, cx + cvx * dt));
        cy = Math.max(24, Math.min(H - 24, cy + cvy * dt));

        // Laser dot erratic movement & timer
        target.timer -= dt;
        target.pauseCd -= dt;
        if (target.pauseCd <= 0) {
          target.pauseCd = 0.65 + Math.random() * 0.7;
          const prevX = target.x;
          target.x = Math.max(34, Math.min(W - 34, target.x + (Math.random() - 0.5) * 140));
          target.y = Math.max(34, Math.min(H - 34, target.y + (Math.random() - 0.5) * 110));
          if (Math.abs(target.x - prevX) > 2) {
            target.dir = target.x >= prevX ? 1 : -1;
          }
        }
        if (target.timer <= 0) {
          combo = 0;
          spawnTarget();
          syncHud();
        }

        // Catch laser dot
        if (Math.hypot(cx - target.x, cy - target.y) < 28) {
          combo += 1;
          catches += 1;
          const mult = Math.min(4, 1 + Math.floor(combo / 3) * 0.5);
          score += Math.round(100 * mult);
          shake = 2.4;
          playCatch(combo);
          burst(target.x, target.y, '#d1d5db', 8);
          burst(target.x, target.y, '#fda4af', 6);
          spawnTarget();

          // Spawn patrolling roomba every 5 catches
          if (catches % 5 === 0 && drones.length < 5) {
            spawnDrone();
          }
          // Occasional catnip node
          if (!catnip.active && catches % 7 === 0) {
            catnip = {
              x: 64 + Math.random() * (W - 128),
              y: 64 + Math.random() * (H - 128),
              active: true,
              life: 8,
            };
          }
          syncHud();
        }

        // Catnip Zoomies
        if (catnip.active) {
          catnip.life -= dt;
          if (catnip.life <= 0) catnip.active = false;
          else if (Math.hypot(cx - catnip.x, cy - catnip.y) < 28) {
            catnip.active = false;
            zoomiesTimer = 6.5;
            shake = 3;
            playZoomies();
            burst(catnip.x, catnip.y, '#a855f7', 16);
            syncHud();
          }
        }

        // Roomba drones
        for (let i = drones.length - 1; i >= 0; i -= 1) {
          const d = drones[i]!;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          if (d.x < 22 || d.x > W - 22) d.vx *= -1;
          if (d.y < 22 || d.y > H - 22) d.vy *= -1;

          if (Math.hypot(cx - d.x, cy - d.y) < 24) {
            if (zoomiesTimer > 0) {
              drones.splice(i, 1);
              score += 250;
              shake = 3.5;
              playExplosion();
              burst(d.x, d.y, '#22d3ee', 16);
              syncHud();
            } else if (invuln <= 0) {
              lives -= 1;
              combo = 0;
              invuln = 1.5;
              shake = 4;
              playMiss();
              burst(cx, cy, '#ff2b24', 18);
              if (lives <= 0) {
                statusRef.current = 'over';
                setStatus('over');
              }
              syncHud();
            }
          }
        }
      }

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const pt = particles[i]!;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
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

      // Arena border snapped cleanly onto the 20px drafting-grid lines
      ctx.strokeStyle = zoomiesTimer > 0 ? 'rgba(168, 85, 247, 0.55)' : 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 1;
      ctx.strokeRect(20.5, 20.5, W - 40, H - 40);

      // Gray pixel-art mouse target + subtle countdown ring
      const tFrac = Math.max(0, target.timer / target.maxTimer);
      ctx.strokeStyle = tFrac < 0.3 ? '#ff2b24' : 'rgba(209, 213, 219, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(target.x, target.y, 16, -Math.PI / 2, -Math.PI / 2 + tFrac * Math.PI * 2);
      ctx.stroke();

      const mouseWag = Math.floor(animTime * 9) % 2;
      const mouseFrame =
        mouseWag === 0
          ? ['...p.p...', '..hgggh..', '.ggggggg.', 'gggggggbp', 't.g...g..']
          : ['...p.p...', '..hgggh..', '.ggggggg.', 'gggggggbp', '.tg...g..'];
      const mColors: Record<string, string> = {
        g: '#9ca3af',
        h: '#d1d5db',
        p: '#fda4af',
        b: '#0a0a0a',
        t: '#9ca3af',
      };
      const mpx = 2;
      const mw = 9 * mpx;
      const mh = mouseFrame.length * mpx;
      const mx = Math.round(target.x - mw / 2);
      const my = Math.round(target.y - mh / 2);
      for (let r = 0; r < mouseFrame.length; r += 1) {
        const row = mouseFrame[r]!;
        for (let c = 0; c < row.length; c += 1) {
          const ch = row[c] ?? '.';
          if (ch === '.') continue;
          const dc = target.dir === 1 ? c : row.length - 1 - c;
          ctx.fillStyle = mColors[ch] ?? '#9ca3af';
          ctx.fillRect(mx + dc * mpx, my + r * mpx, mpx, mpx);
        }
      }

      // Catnip node (#a855f7)
      if (catnip.active) {
        const pulse = 1 + Math.sin(animTime * 9) * 0.15;
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(catnip.x - 7 * pulse, catnip.y - 7 * pulse, 14 * pulse, 14 * pulse);
        ctx.fillStyle = '#ece9e1';
        ctx.fillRect(catnip.x - 2, catnip.y - 2, 4, 4);
      }

      // Roomba drones (#22d3ee / #fbbf24)
      for (const d of drones) {
        ctx.fillStyle = '#0a0a0a';
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(d.x, d.y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(d.x - 4, d.y - 2, 8, 4);
      }

      // CAT sprite (signature #ff2b24 / #fbbf24 palette)
      const showCat = invuln <= 0 || Math.floor(invuln * 14) % 2 === 0;
      if (showCat && catFrames.length > 0) {
        const fIdx = Math.floor(animTime * (zoomiesTimer > 0 ? 14 : 8)) % catFrames.length;
        const frame = catFrames[fIdx]!;
        const px = 3;
        const fw = (frame[0]?.length ?? 0) * px;
        const fh = frame.length * px;
        const ox = Math.round(cx - fw / 2);
        const oy = Math.round(cy - fh / 2);
        for (let r = 0; r < frame.length; r += 1) {
          const row = frame[r]!;
          for (let c = 0; c < row.length; c += 1) {
            const ch = row[c] ?? '.';
            if (ch === '.') continue;
            const dc = facing === 1 ? c : row.length - 1 - c;
            ctx.fillStyle = zoomiesTimer > 0 && ch === 'r' ? '#a855f7' : getPetColor('cat', ch);
            ctx.fillRect(ox + dc * px, oy + r * px, px, px);
          }
        }
      }

      // Particles
      for (const pt of particles) {
        ctx.globalAlpha = Math.max(0, pt.life / 0.55);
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
      canvas.removeEventListener('pointercancel', onPointerUp);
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
          <span className={`${styles.hudItem} ${styles.hudGreen}`}>
            {hud.zoomies ? 'ZOOMIES!' : <>COMBO<strong>x{Math.max(1, hud.combo)}</strong></>}
          </span>
          <span className={`${styles.hudItem} ${styles.hudRed}`}>
            LIVES<strong>{hud.lives}</strong>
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
              {status === 'paused' ? 'PAUSED' : 'CATNAPPED'}
            </div>
            <div className={styles.overlaySub}>
              {status === 'paused'
                ? 'Press P to resume · Shift+R to restart'
                : `SCORE ${hud.score} · BEST ${hud.best} · COMBO x${Math.max(1, hud.combo)}`}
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
            ? 'DRAG TO STEER · TAP TO POUNCE'
            : 'WASD / ←→↑↓ MOVE · SPACE POUNCE · P PAUSE'}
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
