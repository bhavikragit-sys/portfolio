'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { drawDraftingBackdrop, readBestScore, writeBestScore } from './types';
import styles from './PlaygroundModal.module.scss';

const W = 640;
const H = 400;
const SLAB_H = 22;
const BASE_W = 200;

interface Slab {
  x: number;
  y: number;
  w: number;
  level: number;
  tone: 'light' | 'dark';
}
interface CutPiece {
  x: number;
  y: number;
  w: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
}
interface Dust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

export function StackDropGame({ onBestChange }: { onBestChange: (best: number) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hud, setHud] = useState({ score: 0, best: 0, height: 1, combo: 0 });
  const [status, setStatus] = useState<'playing' | 'paused' | 'over'>('playing');

  const statusRef = useRef<'playing' | 'paused' | 'over'>('playing');
  const dropRef = useRef<() => void>(() => {});
  const restartRef = useRef<() => void>(() => {});

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const handleDrop = useCallback(() => {
    if (statusRef.current === 'playing') dropRef.current();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let best = readBestScore('stack');
    let slabs: Slab[] = [];
    let cuts: CutPiece[] = [];
    let dust: Dust[] = [];

    let curX = W / 2 - BASE_W / 2;
    let curW = BASE_W;
    let curY = 0;
    let dir = 1;
    let speed = 185;
    let score = 0;
    let combo = 0;
    let camY = 0;
    let shake = 0;
    let hitstop = 0;
    let lockFlash = 0;
    let lockY = 0;

    const syncHud = () => {
      if (score > best) {
        best = writeBestScore('stack', score);
        onBestChange(best);
      }
      setHud({ score, best, height: slabs.length, combo });
    };

    const spawnDust = (x: number, y: number, color: string, count = 12) => {
      for (let i = 0; i < count; i += 1) {
        dust.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 140,
          vy: -30 - Math.random() * 90,
          life: 0.4 + Math.random() * 0.25,
          color,
        });
      }
    };

    const resetAll = () => {
      const baseY = H - 48;
      slabs = [{ x: W / 2 - BASE_W / 2, y: baseY, w: BASE_W, level: 1, tone: 'light' }];
      cuts = [];
      dust = [];
      curW = BASE_W;
      curY = baseY - SLAB_H;
      curX = 80;
      dir = 1;
      speed = 185;
      score = 0;
      combo = 0;
      camY = 0;
      shake = 0;
      hitstop = 0;
      lockFlash = 0;
      statusRef.current = 'playing';
      setStatus('playing');
      syncHud();
    };

    const performDrop = () => {
      if (statusRef.current !== 'playing') return;
      const top = slabs[slabs.length - 1]!;
      const left = Math.max(curX, top.x);
      const right = Math.min(curX + curW, top.x + top.w);
      const overlap = right - left;

      if (overlap <= 1) {
        // Missed completely
        cuts.push({
          x: curX,
          y: curY,
          w: curW,
          vx: dir * 60,
          vy: 0,
          rot: 0,
          vrot: dir * 1.4,
        });
        shake = 4;
        statusRef.current = 'over';
        setStatus('over');
        syncHud();
        return;
      }

      const delta = curX - top.x;
      if (Math.abs(delta) <= 2.5) {
        // PERFECT alignment lock
        combo += 1;
        curX = top.x;
        let nextW = top.w;
        if (combo > 0 && combo % 5 === 0) {
          nextW = Math.min(BASE_W, top.w + 18);
        }
        slabs.push({
          x: top.x,
          y: curY,
          w: nextW,
          level: slabs.length + 1,
          tone: slabs.length % 2 === 0 ? 'light' : 'dark',
        });
        curW = nextW;
        score += 100 + combo * 25;
        lockFlash = 0.42;
        lockY = curY + SLAB_H;
        hitstop = 0.04;
        shake = 2.5;
        spawnDust(top.x + nextW / 2, curY + SLAB_H, '#35f26a', 16);
      } else {
        // Shear off overhang in #ff2b24
        combo = 0;
        const cutW = curW - overlap;
        const cutX = delta < 0 ? curX : top.x + top.w;
        cuts.push({
          x: cutX,
          y: curY,
          w: cutW,
          vx: delta < 0 ? -45 : 45,
          vy: -20,
          rot: 0,
          vrot: delta < 0 ? -2.1 : 2.1,
        });
        spawnDust(cutX + cutW / 2, curY + SLAB_H / 2, '#ff2b24', 10);

        curX = left;
        curW = overlap;
        slabs.push({
          x: curX,
          y: curY,
          w: curW,
          level: slabs.length + 1,
          tone: slabs.length % 2 === 0 ? 'light' : 'dark',
        });
        score += 50;
        shake = 1.8;
      }

      curY -= SLAB_H;
      speed = Math.min(390, 185 + slabs.length * 9);
      dir = slabs.length % 2 === 0 ? -1 : 1;
      curX = dir > 0 ? 70 : W - 70 - curW;
      syncHud();
    };

    dropRef.current = performDrop;
    restartRef.current = resetAll;
    resetAll();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        performDrop();
      }
      if (e.key === 'p' || e.key === 'P') {
        if (statusRef.current !== 'over') {
          const next = statusRef.current === 'paused' ? 'playing' : 'paused';
          statusRef.current = next;
          setStatus(next);
        }
      }
      if (e.key === 'r' || e.key === 'R') resetAll();
    };

    window.addEventListener('keydown', onKeyDown);

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (hitstop > 0) {
        hitstop = Math.max(0, hitstop - dt);
      } else if (statusRef.current === 'playing') {
        curX += dir * speed * dt;
        const leftBound = 54;
        const rightBound = W - 54 - curW;
        if (curX < leftBound) {
          curX = leftBound;
          dir = 1;
        } else if (curX > rightBound) {
          curX = rightBound;
          dir = -1;
        }
      }

      // Smooth upward camera pan
      const targetCam = Math.max(0, H - 150 - curY);
      camY += (targetCam - camY) * Math.min(1, dt * 6);

      // Update cut pieces & dust
      for (let i = cuts.length - 1; i >= 0; i -= 1) {
        const c = cuts[i]!;
        c.vy += 580 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.rot += c.vrot * dt;
        if (c.y - camY > H + 120) cuts.splice(i, 1);
      }
      for (let i = dust.length - 1; i >= 0; i -= 1) {
        const d = dust[i]!;
        d.vy += 240 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.life -= dt;
        if (d.life <= 0) dust.splice(i, 1);
      }
      lockFlash = Math.max(0, lockFlash - dt);
      shake = Math.max(0, shake - dt * 16);

      // Render
      ctx.save();
      if (shake > 0.1) {
        ctx.translate(
          (Math.random() - 0.5) * shake * 2,
          (Math.random() - 0.5) * shake * 2
        );
      }
      drawDraftingBackdrop(ctx, W, H);

      // Left/right drafting ruler ticks
      ctx.strokeStyle = 'rgba(236, 233, 225, 0.22)';
      ctx.lineWidth = 1;
      for (let y = 0; y < H; y += 22) {
        const len = y % 44 === 0 ? 14 : 7;
        ctx.beginPath();
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(len, y + 0.5);
        ctx.moveTo(W, y + 0.5);
        ctx.lineTo(W - len, y + 0.5);
        ctx.stroke();
      }

      ctx.save();
      ctx.translate(0, camY);

      // Placed slabs
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const s of slabs) {
        ctx.fillStyle = s.tone === 'light' ? '#ece9e1' : '#181818';
        ctx.fillRect(s.x, s.y, s.w, SLAB_H);
        ctx.strokeStyle = s.tone === 'light' ? '#0a0a0a' : 'rgba(236,233,225,0.45)';
        ctx.strokeRect(s.x + 0.5, s.y + 0.5, s.w - 1, SLAB_H - 1);
        ctx.fillStyle = s.tone === 'light' ? '#0a0a0a' : '#8d8a84';
        ctx.fillText(String(s.level).padStart(2, '0'), s.x + s.w / 2, s.y + SLAB_H / 2 + 0.5);
      }

      // Active moving slab
      if (statusRef.current !== 'over') {
        ctx.fillStyle = '#ece9e1';
        ctx.fillRect(curX, curY, curW, SLAB_H);
        ctx.strokeStyle = '#ff2b24';
        ctx.strokeRect(curX + 0.5, curY + 0.5, curW - 1, SLAB_H - 1);
      }

      // Sheared pieces in #ff2b24
      for (const c of cuts) {
        ctx.save();
        ctx.translate(c.x + c.w / 2, c.y + SLAB_H / 2);
        ctx.rotate(c.rot);
        ctx.fillStyle = '#ff2b24';
        ctx.fillRect(-c.w / 2, -SLAB_H / 2, c.w, SLAB_H);
        ctx.restore();
      }

      // PERFECT horizontal laser lock flash
      if (lockFlash > 0) {
        ctx.fillStyle = `rgba(53, 242, 106, ${lockFlash.toFixed(2)})`;
        ctx.fillRect(0, lockY - 1, W, 2);
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.fillStyle = `rgba(53, 242, 106, ${Math.min(1, lockFlash * 2.4).toFixed(2)})`;
        ctx.fillText(`PERFECT x${combo}`, W / 2, lockY - SLAB_H - 14);
      }

      // Dust particles
      for (const d of dust) {
        ctx.globalAlpha = Math.max(0, d.life / 0.65);
        ctx.fillStyle = d.color;
        ctx.fillRect(d.x, d.y, 3, 3);
      }
      ctx.globalAlpha = 1;
      ctx.restore();
      ctx.restore();

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onBestChange]);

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
            LEVEL<strong>{String(hud.height).padStart(2, '0')}</strong>
          </span>
          <span className={`${styles.hudItem} ${styles.hudGreen}`}>
            COMBO<strong>x{Math.max(1, hud.combo)}</strong>
          </span>
        </div>
      </div>

      <div className={styles.canvasWrap} onClick={handleDrop}>
        <canvas ref={canvasRef} className={styles.canvas} tabIndex={0} />
        {status !== 'playing' && (
          <div className={styles.overlayMsg} onClick={(e) => e.stopPropagation()}>
            <div className={styles.overlayTitle}>
              {status === 'paused' ? 'PAUSED' : 'TOWER LOST'}
            </div>
            <div className={styles.overlaySub}>
              {status === 'paused'
                ? 'Press P to resume'
                : `Height: ${hud.height} · Score: ${hud.score}`}
            </div>
            <button
              type="button"
              className={styles.playBtn}
              onClick={() => {
                if (status === 'paused') {
                  statusRef.current = 'playing';
                  setStatus('playing');
                } else {
                  restartRef.current();
                }
              }}
            >
              {status === 'paused' ? 'RESUME' : 'RETRY'}
            </button>
          </div>
        )}
      </div>

      <div className={styles.legend}>
        <span>SPACE / CLICK DROP · P PAUSE · R RESTART</span>
        <span>STACK.DROP</span>
      </div>
    </div>
  );
}
