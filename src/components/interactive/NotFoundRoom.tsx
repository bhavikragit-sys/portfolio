'use client';

import { useEffect, useRef, useState } from 'react';
import { PETS, getPetColor } from '@/data/pets';
import styles from '@/app/not-found.module.scss';

const W = 160;
const H = 110;
const CONFETTI_COLORS = ['#ff2b24', '#fbbf24', '#35f26a', '#22d3ee'] as const;

export function NotFoundRoom() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [message, setMessage] = useState(
    'The lights went out and the page is missing. Move your torch to find it.'
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const botFrame = PETS.bot.frames.idle[0] ?? [];
    const botW = botFrame[0]?.length ?? PETS.bot.width;
    const botH = botFrame.length || PETS.bot.height;

    let raf = 0;
    let tabVisible = !document.hidden;
    let tx = 40;
    let ty = 50;
    let lx = 40;
    let ly = 50;
    let seen = 0;
    let found = 0;
    let foundWallMs = 0;
    let page = { x: 20, y: 40 };

    const hidePage = () => {
      page = {
        x: Math.random() < 0.5 ? 8 + Math.random() * 40 : 112 + Math.random() * 36,
        y: 12 + Math.random() * 72,
      };
    };

    const setPointerTarget = (clientX: number, clientY: number) => {
      const r = canvas.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      tx = Math.max(0, Math.min(W, ((clientX - r.left) / r.width) * W));
      ty = Math.max(0, Math.min(H, ((clientY - r.top) / r.height) * H));
    };

    const onPointerMove = (e: PointerEvent) => {
      setPointerTarget(e.clientX, e.clientY);
    };

    const onPointerDown = (e: PointerEvent) => {
      setPointerTarget(e.clientX, e.clientY);
      // Require an explicit new tap after a ~700ms cooldown so trailing drag presses never reset immediately
      if (found > 0 && performance.now() - foundWallMs >= 700) {
        found = 0;
        foundWallMs = 0;
        seen = 0;
        hidePage();
        setMessage('It ran off again. Find it!');
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const stepMap: Record<string, [number, number]> = {
        ArrowLeft: [-8, 0],
        ArrowRight: [8, 0],
        ArrowUp: [0, -8],
        ArrowDown: [0, 8],
      };
      const delta = stepMap[e.key];
      if (!delta) return;
      e.preventDefault();
      tx = Math.max(0, Math.min(W, tx + delta[0]));
      ty = Math.max(0, Math.min(H, ty + delta[1]));
    };

    const onVisChange = () => {
      tabVisible = !document.hidden;
    };

    const box = (col: string, a: number, b: number, w: number, h: number) => {
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(a), Math.round(b), w, h);
    };

    const draw = (t: number) => {
      if (!tabVisible) {
        raf = requestAnimationFrame(draw);
        return;
      }
      lx += (tx - lx) * 0.2;
      ly += (ty - ly) * 0.2;

      // Dark pixel room with faint 10px grid
      box('#101018', 0, 0, W, H);
      for (let i = 0; i < W; i += 10) {
        box('#22222e', i, 0, 1, H);
        box('#22222e', 0, i, W, 1);
      }

      // Check torch proximity to hidden page
      const near = Math.hypot(lx - page.x - 5, ly - page.y - 7) < 14;
      if (found === 0) {
        seen = near ? seen + 1 : 0;
        if (seen > 30) {
          found = Math.max(1, t);
          foundWallMs = performance.now();
          setMessage('Found it! Sadly, it’s blank. Head home, or tap to hide it again.');
        }
      }

      // Hidden blank page with folded corner and tiny face
      const bob = calm ? 0 : Math.sin(t / 300) * 1.5;
      box('#f5f0e6', page.x, page.y + bob, 11, 14);
      box('#8d8a84', page.x + 8, page.y + bob, 3, 3);
      box('#111111', page.x + 3, page.y + 5 + bob, 1, 2);
      box('#111111', page.x + 7, page.y + 5 + bob, 1, 2);
      box('#111111', page.x + 3, page.y + 10 + bob, 5, 1);

      // Radial torchlight darkness mask until found
      if (!found) {
        const g = ctx.createRadialGradient(lx, ly, 12, lx, ly, 28);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(0,0,0,0.97)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }

      // Shared shaded 3-tone BOT sprite centered at bottom, eyes tracking torch X
      const look = Math.sign(Math.round((lx - W / 2) / 25));
      const hop = found && !calm ? Math.abs(Math.sin((t - found) / 160)) * 7 : 0;
      const startX = Math.floor((W - botW) / 2);
      const startY = H - botH - 2 - hop;

      for (let r = 0; r < botFrame.length; r += 1) {
        const row = botFrame[r];
        if (!row) continue;
        for (let c = 0; c < row.length; c += 1) {
          const ch = row[c] ?? '.';
          if (ch === '.') continue;
          const isVisorEye = ch === 'g' && (r === 5 || r === 6);
          if (isVisorEye) {
            box('#0a0a0a', startX + c, startY + r, 1, 1);
            box(getPetColor('bot', ch), startX + c + look, startY + r, 1, 1);
          } else {
            box(getPetColor('bot', ch), startX + c, startY + r, 1, 1);
          }
        }
      }

      // Celebration pixel confetti
      if (found) {
        for (let i = 0; i < 24; i += 1) {
          const k = (t - found) / 12 + i * 19;
          const col = CONFETTI_COLORS[i % CONFETTI_COLORS.length] ?? '#ff2b24';
          box(col, (i * 47) % W, k % (H + 5), 2, 2);
        }
      }

      raf = requestAnimationFrame(draw);
    };

    hidePage();
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('keydown', onKeyDown);
    document.addEventListener('visibilitychange', onVisChange);
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, []);

  return (
    <div className={styles.roomWrap}>
      <p className={styles.msg} aria-live="polite">
        {message}
      </p>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        tabIndex={0}
        className={styles.canvas}
        aria-label="Dark room. Move the pointer or arrow keys to search for the lost page."
      />
    </div>
  );
}
