'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { drawDraftingBackdrop, readBestScore, writeBestScore } from './types';
import {
  playExplosion,
  playLaser,
  playLevelUp,
  playMiss,
  playMystery,
  playRockSplit,
} from './sfx';
import styles from './PlaygroundModal.module.scss';

const W = 640;
const H = 400;
const ROCK_COLORS = ['#ece9e1', '#22d3ee', '#a855f7', '#fbbf24'] as const;

interface Rock {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: 3 | 2 | 1; // Large -> Medium -> Small
  radius: number;
  rot: number;
  vrot: number;
  color: string;
  verts: number[];
  flash: number;
}
interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  enemy: boolean;
}
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

export function VectorRockGame({ onBestChange }: { onBestChange: (best: number) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onBestRef = useRef(onBestChange);
  const [hud, setHud] = useState({ score: 0, best: 0, wave: 1, lives: 3 });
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

  const handleRestart = useCallback(() => {
    restartRef.current();
  }, []);

  // Runs ONCE per mount — never restarts when score/best/props update
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let best = readBestScore('vector');
    let score = 0;
    let wave = 1;
    let lives = 3;

    let sx = W / 2;
    let sy = H / 2;
    let svx = 0;
    let svy = 0;
    let angle = -Math.PI / 2;
    let invuln = 1.8;
    let fireCd = 0;
    let shake = 0;
    let waveFlash = 0.9;
    let ufoTimer = 18;
    let ufo = { active: false, x: -30, y: 80, dir: 1, fireCd: 1.4 };

    let rocks: Rock[] = [];
    let bullets: Bullet[] = [];
    let particles: Particle[] = [];
    const held = new Set<string>();
    let touchTarget: { x: number; y: number } | null = null;

    const syncHud = () => {
      if (score > best) {
        best = writeBestScore('vector', score);
        onBestRef.current(best);
      }
      setHud({ score, best, wave, lives });
    };

    const makeRock = (x: number, y: number, size: 3 | 2 | 1, speedScale = 1): Rock => {
      const radius = size === 3 ? 32 : size === 2 ? 19 : 11;
      const baseSpeed = (size === 3 ? 42 : size === 2 ? 72 : 112) * speedScale;
      const ang = Math.random() * Math.PI * 2;
      const vertCount = size === 3 ? 10 : size === 2 ? 8 : 7;
      const verts = Array.from({ length: vertCount }, () => 0.72 + Math.random() * 0.42);
      return {
        x,
        y,
        vx: Math.cos(ang) * baseSpeed,
        vy: Math.sin(ang) * baseSpeed,
        size,
        radius,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 1.4,
        color: ROCK_COLORS[Math.floor(Math.random() * ROCK_COLORS.length)]!,
        verts,
        flash: 0,
      };
    };

    const spawnWave = (wNum: number) => {
      rocks = [];
      bullets = [];
      const count = Math.min(9, 4 + wNum);
      const speedScale = Math.min(1.8, 1 + (wNum - 1) * 0.1);
      for (let i = 0; i < count; i += 1) {
        let rx = 0;
        let ry = 0;
        do {
          rx = Math.random() * W;
          ry = Math.random() * H;
        } while (Math.hypot(rx - sx, ry - sy) < 120);
        rocks.push(makeRock(rx, ry, 3, speedScale));
      }
      waveFlash = 1.0;
    };

    const burst = (x: number, y: number, color: string, count = 12) => {
      for (let i = 0; i < count; i += 1) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const spd = 40 + Math.random() * 120;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.35 + Math.random() * 0.25,
          color,
        });
      }
    };

    const wrap = (val: number, max: number) => {
      if (val < -24) return max + 20;
      if (val > max + 24) return -20;
      return val;
    };

    const resetAll = () => {
      score = 0;
      wave = 1;
      lives = 3;
      sx = W / 2;
      sy = H / 2;
      svx = 0;
      svy = 0;
      angle = -Math.PI / 2;
      invuln = 1.8;
      fireCd = 0;
      ufoTimer = 18;
      ufo = { active: false, x: -30, y: 80, dir: 1, fireCd: 1.4 };
      particles = [];
      held.clear();
      touchTarget = null;
      spawnWave(1);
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
      if (lower === 'arrowup' || lower === 'w') held.add('thrust');
      if (e.key === ' ') held.add('fire');
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const lower = e.key.toLowerCase();
      if (lower === 'arrowleft' || lower === 'a') held.delete('left');
      if (lower === 'arrowright' || lower === 'd') held.delete('right');
      if (lower === 'arrowup' || lower === 'w') held.delete('thrust');
      if (e.key === ' ') held.delete('fire');
    };

    const updateTouch = (clientX: number, clientY: number) => {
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
      updateTouch(e.clientX, e.clientY);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!touchTarget) return;
      updateTouch(e.clientX, e.clientY);
    };

    const onPointerUp = () => {
      touchTarget = null;
    };

    const onVisibility = () => {
      if (document.hidden) clearHeld();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearHeld);
    document.addEventListener('visibilitychange', onVisibility);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      let thrusting = false;
      if (statusRef.current === 'playing' && !document.hidden) {
        if (touchTarget) {
          const desired = Math.atan2(touchTarget.y - sy, touchTarget.x - sx);
          let diff = desired - angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          angle += diff * Math.min(1, dt * 10);
          if (Math.hypot(touchTarget.x - sx, touchTarget.y - sy) > 28) {
            thrusting = true;
          }
        } else {
          if (held.has('left')) angle -= 3.6 * dt;
          if (held.has('right')) angle += 3.6 * dt;
          if (held.has('thrust')) thrusting = true;
        }

        if (thrusting) {
          svx += Math.cos(angle) * 280 * dt;
          svy += Math.sin(angle) * 280 * dt;
        }

        // Smooth inertia/drag
        svx *= 0.985;
        svy *= 0.985;
        sx = wrap(sx + svx * dt, W);
        sy = wrap(sy + svy * dt, H);

        invuln = Math.max(0, invuln - dt);
        fireCd = Math.max(0, fireCd - dt);
        waveFlash = Math.max(0, waveFlash - dt);

        if ((held.has('fire') || touchTarget !== null) && fireCd <= 0) {
          fireCd = 0.21;
          playLaser();
          bullets.push({
            x: sx + Math.cos(angle) * 14,
            y: sy + Math.sin(angle) * 14,
            vx: Math.cos(angle) * 440 + svx * 0.2,
            vy: Math.sin(angle) * 440 + svy * 0.2,
            life: 0.95,
            enemy: false,
          });
        }

        // Occasional UFO hunter
        if (!ufo.active) {
          ufoTimer -= dt;
          if (ufoTimer <= 0) {
            ufoTimer = 18 + Math.random() * 8;
            ufo = {
              active: true,
              dir: Math.random() < 0.5 ? 1 : -1,
              x: Math.random() < 0.5 ? -26 : W + 26,
              y: 58 + Math.random() * (H - 120),
              fireCd: 1.4,
            };
            ufo.x = ufo.dir > 0 ? -26 : W + 26;
            playMystery();
          }
        } else {
          ufo.x += ufo.dir * 95 * dt;
          ufo.fireCd -= dt;
          if (ufo.fireCd <= 0) {
            ufo.fireCd = 1.6;
            const aim = Math.atan2(sy - ufo.y, sx - ufo.x) + (Math.random() - 0.5) * 0.25;
            bullets.push({
              x: ufo.x,
              y: ufo.y,
              vx: Math.cos(aim) * 240,
              vy: Math.sin(aim) * 240,
              life: 1.6,
              enemy: true,
            });
          }
          if (ufo.x < -50 || ufo.x > W + 50) ufo.active = false;
        }

        // Update rocks
        for (const r of rocks) {
          r.x = wrap(r.x + r.vx * dt, W);
          r.y = wrap(r.y + r.vy * dt, H);
          r.rot += r.vrot * dt;
          if (r.flash > 0) r.flash = Math.max(0, r.flash - dt);

          // Ship vs rock collision
          if (invuln <= 0 && Math.hypot(r.x - sx, r.y - sy) < r.radius + 9) {
            lives -= 1;
            invuln = 1.8;
            sx = W / 2;
            sy = H / 2;
            svx = 0;
            svy = 0;
            shake = 4;
            playMiss();
            burst(sx, sy, '#ff2b24', 18);
            if (lives <= 0) {
              statusRef.current = 'over';
              setStatus('over');
            }
            syncHud();
          }
        }

        // Update bullets & collisions
        for (let i = bullets.length - 1; i >= 0; i -= 1) {
          const b = bullets[i]!;
          b.x = wrap(b.x + b.vx * dt, W);
          b.y = wrap(b.y + b.vy * dt, H);
          b.life -= dt;
          if (b.life <= 0) {
            bullets.splice(i, 1);
            continue;
          }

          if (b.enemy) {
            if (invuln <= 0 && Math.hypot(b.x - sx, b.y - sy) < 12) {
              bullets.splice(i, 1);
              lives -= 1;
              invuln = 1.8;
              shake = 4;
              playMiss();
              burst(sx, sy, '#ff2b24', 16);
              if (lives <= 0) {
                statusRef.current = 'over';
                setStatus('over');
              }
              syncHud();
            }
            continue;
          }

          // Player bullet vs UFO
          if (ufo.active && Math.hypot(b.x - ufo.x, b.y - ufo.y) < 18) {
            ufo.active = false;
            bullets.splice(i, 1);
            score += 400;
            shake = 3.5;
            playExplosion();
            burst(ufo.x, ufo.y, '#ff2b24', 20);
            syncHud();
            continue;
          }

          // Player bullet vs rocks
          for (let j = rocks.length - 1; j >= 0; j -= 1) {
            const r = rocks[j]!;
            if (Math.hypot(b.x - r.x, b.y - r.y) < r.radius + 2) {
              bullets.splice(i, 1);
              rocks.splice(j, 1);
              const pts = r.size === 3 ? 60 : r.size === 2 ? 100 : 150;
              score += pts;
              shake = r.size === 3 ? 2.8 : 1.8;
              burst(r.x, r.y, '#ece9e1', 5);
              burst(r.x, r.y, r.color, 10);
              if (r.size > 1) {
                playRockSplit();
                const nextSz = (r.size - 1) as 2 | 1;
                const sc = Math.min(1.8, 1 + (wave - 1) * 0.1);
                rocks.push(makeRock(r.x, r.y, nextSz, sc));
                rocks.push(makeRock(r.x, r.y, nextSz, sc));
              } else {
                playExplosion();
              }
              syncHud();
              break;
            }
          }
        }

        if (rocks.length === 0) {
          wave += 1;
          score += 200;
          playLevelUp();
          spawnWave(wave);
          syncHud();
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

      // Render
      ctx.save();
      if (shake > 0.1) {
        ctx.translate(
          (Math.random() - 0.5) * shake * 2,
          (Math.random() - 0.5) * shake * 2
        );
      }

      drawDraftingBackdrop(ctx, W, H);

      // Rocks (crisp 1.5px vector wireframes)
      ctx.lineWidth = 1.5;
      for (const r of rocks) {
        ctx.save();
        ctx.translate(r.x, r.y);
        ctx.rotate(r.rot);
        ctx.strokeStyle = r.flash > 0 ? '#ece9e1' : r.color;
        ctx.beginPath();
        for (let i = 0; i < r.verts.length; i += 1) {
          const ang = (i / r.verts.length) * Math.PI * 2;
          const rad = r.radius * r.verts[i]!;
          const px = Math.cos(ang) * rad;
          const py = Math.sin(ang) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }

      // UFO hunter
      if (ufo.active) {
        ctx.save();
        ctx.translate(ufo.x, ufo.y);
        ctx.strokeStyle = '#ff2b24';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-16, 2);
        ctx.lineTo(-8, -6);
        ctx.lineTo(8, -6);
        ctx.lineTo(16, 2);
        ctx.lineTo(10, 8);
        ctx.lineTo(-10, 8);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }

      // Lasers with short glow trails
      for (const b of bullets) {
        ctx.strokeStyle = b.enemy ? '#ff2b24' : '#35f26a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x - b.vx * 0.028, b.y - b.vy * 0.028);
        ctx.stroke();
      }

      // Player ship
      const showShip = invuln <= 0 || Math.floor(invuln * 14) % 2 === 0;
      if (showShip && statusRef.current !== 'over') {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(angle);
        ctx.strokeStyle = '#ece9e1';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(-10, -8);
        ctx.lineTo(-6, 0);
        ctx.lineTo(-10, 8);
        ctx.closePath();
        ctx.stroke();

        // Thruster flame
        if (thrusting) {
          ctx.strokeStyle = Math.random() < 0.5 ? '#fbbf24' : '#f97316';
          ctx.beginPath();
          ctx.moveTo(-8, -4);
          ctx.lineTo(-16 - Math.random() * 6, 0);
          ctx.lineTo(-8, 4);
          ctx.stroke();
        }
        ctx.restore();

        // Cyan spawn shield ring
        if (invuln > 0) {
          ctx.strokeStyle = 'rgba(34, 211, 238, 0.48)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(sx, sy, 18, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Wave telegraph
      if (waveFlash > 0) {
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = `rgba(34, 211, 238, ${Math.min(1, waveFlash).toFixed(2)})`;
        ctx.fillText(
          wave > 1 ? `WAVE ${String(wave).padStart(2, '0')} · INCOMING` : 'WAVE 01',
          W / 2,
          24
        );
      }

      // Particles
      for (const pt of particles) {
        ctx.globalAlpha = Math.max(0, pt.life / 0.6);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x, pt.y, 2.5, 2.5);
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
      window.removeEventListener('blur', clearHeld);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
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
            WAVE<strong>{String(hud.wave).padStart(2, '0')}</strong>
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
          style={{ touchAction: 'none' }}
          tabIndex={0}
        />
        {status !== 'playing' && (
          <div className={styles.overlayMsg}>
            <div className={styles.overlayTitle}>
              {status === 'paused' ? 'PAUSED' : 'HULL BREACHED'}
            </div>
            <div className={styles.overlaySub}>
              {status === 'paused'
                ? 'Press P to resume · Shift+R to restart'
                : `SCORE ${hud.score} · BEST ${hud.best} · WAVE ${String(hud.wave).padStart(2, '0')}`}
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
            ? 'DRAG TO STEER · AUTO-FIRE · P PAUSE'
            : '←→ TURN · ↑ THRUST · SPACE FIRE · P PAUSE'}
        </span>
        <span>VECTOR.ROCK</span>
      </div>
    </div>
  );
}
