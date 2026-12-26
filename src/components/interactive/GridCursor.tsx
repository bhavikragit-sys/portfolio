'use client';

import { useEffect, useRef, useState } from 'react';
import { subscribeToMasterTicker } from '@/lib/motion/ticker';
import styles from './GridCursor.module.scss';

const GRID_SIZE = 18;
const FADE_MS = 650;

const NO_TRAIL_SELECTOR = [
  '[data-no-cursor-trail]',
  '[role="dialog"]',
  '#dot-console',
  '.footer-pet-rail',
  '#board',
  'form',
  'canvas',
  'input',
  'textarea',
  'select',
  'button',
  'a',
  '[role="button"]',
  '[contenteditable="true"]',
].join(',');

function isRestrictedTarget(target: EventTarget | null, buttons: number): boolean {
  if (buttons !== 0) return true; // Pause spawning during active drag
  if (!(target instanceof Element)) return false;
  return target.closest(NO_TRAIL_SELECTOR) !== null;
}

/**
 * Red pixel trail that snaps to the 18×18px drafting grid behind page content.
 * Skips mounting completely on touch/mobile and reduced-motion devices.
 */
export function GridCursor() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (canHover && !calm) {
      const t = window.setTimeout(() => setEnabled(true), 0);
      return () => window.clearTimeout(t);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cells = new Map<string, number>();
    let width = 0;
    let height = 0;
    let dpr = 1;
    let lastCol = -999;
    let lastRow = -999;
    let hasPainted = false;
    let tabVisible = !document.hidden;

    const onVisChange = () => {
      tabVisible = document.visibilityState !== 'hidden';
      if (!tabVisible) {
        cells.clear();
        lastCol = -999;
        lastRow = -999;
      }
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      hasPainted = false;
    };

    const stamp = (col: number, row: number, now: number) => {
      if (col < 0 || row < 0) return;
      cells.set(`${col},${row}`, now);
    };

    const onMove = (e: PointerEvent) => {
      if (isRestrictedTarget(e.target, e.buttons)) {
        // Stop spawning new pixels & reset interpolation anchor so existing cells fade naturally
        lastCol = -999;
        lastRow = -999;
        return;
      }

      const col = Math.floor(e.clientX / GRID_SIZE);
      const row = Math.floor(e.clientY / GRID_SIZE);
      if (col === lastCol && row === lastRow) return;

      const now = performance.now();
      if (lastCol !== -999 && lastRow !== -999) {
        const dc = col - lastCol;
        const dr = row - lastRow;
        const steps = Math.min(Math.max(Math.abs(dc), Math.abs(dr)), 24);
        for (let i = 1; i <= steps; i++) {
          const ic = Math.round(lastCol + (dc * i) / steps);
          const ir = Math.round(lastRow + (dr * i) / steps);
          stamp(ic, ir, now);
        }
      } else {
        stamp(col, row, now);
      }

      lastCol = col;
      lastRow = row;
    };

    const onLeave = () => {
      lastCol = -999;
      lastRow = -999;
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    document.addEventListener('visibilitychange', onVisChange);

    const unsubscribe = subscribeToMasterTicker(() => {
      if (!tabVisible) return;
      if (cells.size === 0) {
        if (hasPainted) {
          ctx.clearRect(0, 0, width, height);
          hasPainted = false;
        }
        return;
      }

      const now = performance.now();
      ctx.clearRect(0, 0, width, height);

      for (const [key, ts] of cells) {
        const age = now - ts;
        if (age >= FADE_MS) {
          cells.delete(key);
          continue;
        }

        const t = 1 - age / FADE_MS;
        const alpha = Math.pow(t, 1.35) * 0.92;
        const g = Math.round(43 * Math.pow(t, 1.8));
        const b = Math.round(36 * Math.pow(t, 1.8));
        const r = Math.round(90 + 165 * Math.pow(t, 0.7));

        const sep = key.indexOf(',');
        const col = Number(key.slice(0, sep));
        const row = Number(key.slice(sep + 1));

        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
        ctx.fillRect(col * GRID_SIZE + 1, row * GRID_SIZE + 1, GRID_SIZE - 1, GRID_SIZE - 1);
      }

      hasPainted = cells.size > 0;
    });

    return () => {
      unsubscribe();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, [enabled]);

  if (!enabled) return null;

  return <canvas ref={canvasRef} className={styles.cursorCanvas} aria-hidden="true" />;
}
