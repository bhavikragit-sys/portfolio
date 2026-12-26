'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { drawDraftingBackdrop, readBestScore, writeBestScore } from './types';
import { playMiss, playPerfect, playSlice } from './sfx';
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
  const onBestRef = useRef(onBestChange);
  const [hud, setHud] = useState({ score: 0, best: 0, height: 1, combo: 0, maxCombo: 0 });
  const [status, setStatus] = useState<'playing' | 'paused' | 'over'>('playing');

  const statusRef = useRef<'playing' | 'paused' | 'over'>('playing');
  const dropRef = useRef<() => void>(() => {});
  const restartRef = useRef<() => void>(() => {});

  useEffect(() => {
    onBestRef.current = onBestChange;
  }, [onBestChange]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const handlePointerDrop = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if (statusRef.current === 'playing') dropRef.current();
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
    let maxCombo = 0;
    let camY = 0;
    let shake = 0;
    let hitstop = 0;
    let lockFlash = 0;
    let lockY = 0;
    let floatPing: { text: string; x: number; y: number; life: number } | null = null;
    let milestoneFlash = 0;
    let milestoneText = '';

    const syncHud = () => {
      if (score > best) {
        best = writeBestScore('stack', score);
        onBestRef.current(best);
      }
      setHud({ score, best, height: slabs.length, combo, maxCombo });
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
      maxCombo = 0;
      camY = 0;
      shake = 0;
      hitstop = 0;
      lockFlash = 0;
      floatPing = null;
      statusRef.current = 'playing';
      setStatus('playing');
      syncHud();
    };

    const performDrop = () => {
      if (statusRef.current !== 'playing') return;
      const top = slabs[slabs.length - 1]!;
      const currLeft = curX;
      const currRight = curX + curW;
      const prevLeft = top.x;
      const prevRight = top.x + top.w;
      const overlap = Math.min(currRight, prevRight) - Math.max(currLeft, prevLeft);

      if (overlap <= 0) {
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
        playMiss();
        statusRef.current = 'over';
        setStatus('over');
        syncHud();
        return;
      }

      const delta = curX - top.x;
      if (Math.abs(delta) <= 3) {
        combo += 1;
        if (combo > maxCombo) maxCombo = combo;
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
        const pts = 100 + combo * 25;
        score += pts;
        lockFlash = 0.42;
        lockY = curY + SLAB_H;
        floatPing = {
          text: `+${pts} · x${combo}`,
          x: top.x + nextW / 2,
          y: curY - 12,
          life: 0.78,
        };
        hitstop = 0.04;
        shake = 2.5;
        playPerfect(combo);
        spawnDust(top.x + nextW / 2, curY + SLAB_H, '#35f26a', 16);
      } else {
        combo = 0;
        playSlice();
        const cutW = curW - overlap;
        const cutX = delta < 0 ? curX : prevRight;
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

        curX = Math.max(currLeft, prevLeft);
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
      const lvl = slabs.length;
      // Smooth height-based ramp: +6% every 3 blocks, capped at ~2.4x base speed
      const tierSteps = Math.floor(lvl / 3);
      const tempoBump = lvl > 0 && lvl % 10 === 0 ? 18 : 0;
      speed = Math.min(185 * 2.4, 185 * Math.pow(1.06, tierSteps) + tempoBump);
      dir = lvl % 2 === 0 ? -1 : 1;
      curX = dir > 0 ? 64 : W - 64 - curW;

      if (lvl === 10 || lvl === 20 || lvl === 30 || (lvl > 30 && lvl % 10 === 0)) {
        milestoneText = `LVL ${lvl}`;
        milestoneFlash = 1.0;
      }
      syncHud();
    };

    dropRef.current = performDrop;
    restartRef.current = resetAll;
    resetAll();

    const onKeyDown = (e: KeyboardEvent) => {
      if ([' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
        e.preventDefault();
      }
      if (e.repeat) return;

      const lower = e.key.toLowerCase();
      if (e.key === ' ' || e.key === 'ArrowDown') {
        performDrop();
        return;
      }
      if (lower === 'p') {
        // Faint vertical dashed drafting guide lines from top placed slab's edges
      const topSlab = slabs[slabs.length - 1];
      if (topSlab && statusRef.current !== 'over') {
        ctx.save();
        ctx.strokeStyle = 'rgba(236, 233, 225, 0.14)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(topSlab.x + 0.5, topSlab.y);
        ctx.lineTo(topSlab.x + 0.5, curY - 46);
        ctx.moveTo(topSlab.x + topSlab.w - 0.5, topSlab.y);
        ctx.lineTo(topSlab.x + topSlab.w - 0.5, curY - 46);
        ctx.stroke();
        ctx.restore();
      }

      if (statusRef.current !== 'over') {
          const next = statusRef.current === 'paused' ? 'playing' : 'paused';
          statusRef.current = next;
          setStatus(next);
        }
        return;
      }
      if (lower === 'r') {
        if (statusRef.current !== 'playing' || e.shiftKey) {
          resetAll();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      if (hitstop > 0) {
        hitstop = Math.max(0, hitstop - dt);
      } else if (statusRef.current === 'playing' && !document.hidden) {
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

      // Smooth upward camera pan keeps active slab comfortably framed at height 30+
      const targetCam = Math.max(0, H * 0.42 - curY);
      camY += (targetCam - camY) * Math.min(1, dt * 6.5);

      for (let i = cuts.length - 1; i >= 0; i -= 1) {
        const c = cuts[i]!;
        c.vy += 580 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.rot += c.vrot * dt;
        if (c.y + camY > H + 120) cuts.splice(i, 1);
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
      milestoneFlash = Math.max(0, milestoneFlash - dt);
      if (floatPing) {
        floatPing.y -= 28 * dt;
        floatPing.life -= dt;
        if (floatPing.life <= 0) floatPing = null;
      }
      shake = Math.max(0, shake - dt * 16);

      ctx.save();
      if (shake > 0.1) {
        ctx.translate(
          (Math.random() - 0.5) * shake * 2,
          (Math.random() - 0.5) * shake * 2
        );
      }
      drawDraftingBackdrop(ctx, W, H);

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

      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const s of slabs) {
        if (s.y + camY > H + 40) continue;
        ctx.fillStyle = s.tone === 'light' ? '#ece9e1' : '#181818';
        ctx.fillRect(s.x, s.y, s.w, SLAB_H);
        ctx.strokeStyle = s.tone === 'light' ? '#0a0a0a' : 'rgba(236,233,225,0.45)';
        ctx.strokeRect(s.x + 0.5, s.y + 0.5, s.w - 1, SLAB_H - 1);
        ctx.fillStyle = s.tone === 'light' ? '#0a0a0a' : '#8d8a84';
        ctx.fillText(
          String(s.level).padStart(2, '0'),
          s.x + s.w / 2,
          s.y + SLAB_H / 2 + 0.5
        );
      }

      // Faint vertical dashed drafting guide lines from top placed slab's edges
      const topSlab = slabs[slabs.length - 1];
      if (topSlab && statusRef.current !== 'over') {
        ctx.save();
        ctx.strokeStyle = 'rgba(236, 233, 225, 0.14)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(topSlab.x + 0.5, topSlab.y);
        ctx.lineTo(topSlab.x + 0.5, curY - 46);
        ctx.moveTo(topSlab.x + topSlab.w - 0.5, topSlab.y);
        ctx.lineTo(topSlab.x + topSlab.w - 0.5, curY - 46);
        ctx.stroke();
        ctx.restore();
      }

      if (statusRef.current !== 'over') {
        ctx.fillStyle = '#ece9e1';
        ctx.fillRect(curX, curY, curW, SLAB_H);
        ctx.strokeStyle = '#ff2b24';
        ctx.strokeRect(curX + 0.5, curY + 0.5, curW - 1, SLAB_H - 1);
      }

      for (const c of cuts) {
        ctx.save();
        ctx.translate(c.x + c.w / 2, c.y + SLAB_H / 2);
        ctx.rotate(c.rot);
        ctx.fillStyle = '#ff2b24';
        ctx.fillRect(-c.w / 2, -SLAB_H / 2, c.w, SLAB_H);
        ctx.restore();
      }

      if (lockFlash > 0) {
        ctx.fillStyle = `rgba(53, 242, 106, ${lockFlash.toFixed(2)})`;
        ctx.fillRect(0, lockY - 1, W, 2);
      }
      if (floatPing) {
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.fillStyle = `rgba(53, 242, 106, ${Math.min(1, floatPing.life * 1.4).toFixed(2)})`;
        ctx.fillText(floatPing.text, floatPing.x, floatPing.y);
      }

      for (const d of dust) {
        ctx.globalAlpha = Math.max(0, d.life / 0.65);
        ctx.fillStyle = d.color;
        ctx.fillRect(d.x, d.y, 3, 3);
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      if (milestoneFlash > 0) {
        ctx.font = '700 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = `rgba(53, 242, 106, ${Math.min(1, milestoneFlash).toFixed(2)})`;
        ctx.fillText(milestoneText, W / 2, 26);
      }
      ctx.restore();

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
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
            LEVEL<strong>{String(hud.height).padStart(2, '0')}</strong>
          </span>
          <span className={`${styles.hudItem} ${styles.hudGreen}`}>
            COMBO<strong>x{Math.max(1, hud.combo)}</strong>
          </span>
        </div>
      </div>

      <div className={styles.canvasWrap} onPointerDown={handlePointerDrop}>
        <canvas ref={canvasRef} className={styles.canvas} tabIndex={0} />
        {status !== 'playing' && (
          <div
            className={styles.overlayMsg}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className={styles.overlayTitle}>
              {status === 'paused' ? 'PAUSED' : 'TOWER LOST'}
            </div>
            <div className={styles.overlaySub}>
              {status === 'paused'
                ? 'Press P to resume · Shift+R to restart'
                : `HEIGHT ${hud.height} · BEST ${hud.best} · MAX COMBO x${Math.max(1, hud.maxCombo)}`}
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
        <span>SPACE / TAP DROP · P PAUSE · SHIFT+R RESTART</span>
        <span>STACK.DROP</span>
      </div>
    </div>
  );
}
