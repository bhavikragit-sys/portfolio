'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { subscribeToMasterTicker } from '@/lib/motion/ticker';

interface Dot {
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  r: number;
  v: number;
  bucket: number;
  seed: number;
}

const CANVAS_W = 452;
const CANVAS_H = 532;
const STEP = 7;
const BUCKETS = 12;
const BRUSH_RADIUS = 115;
const GLYPHS = '012479{};<>#/=()[]+';
// ASCII character density ramp for RAW mode (sparse -> dense)
const ASCII_RAMP = ' .:-=+*#%@';

const BUCKET_COLORS = Array.from({ length: BUCKETS }, (_, i) => {
  const v = i / (BUCKETS - 1);
  const l = Math.round(48 + 207 * v);
  return `rgb(${l},${l},${l})`;
});

export type PortraitMode = 'render' | 'raw';

/**
 * Pixelated monochrome portrait that ripples fluidly under the pointer/touch,
 * morphs hovered dots into numbers & code characters, and supports RENDER / RAW modes.
 */
export function PortraitCanvas({
  className,
  mode = 'render',
}: {
  className?: string;
  mode?: PortraitMode;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modeRef = useRef<PortraitMode>(mode);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dots: Dot[] = [];
    let mx = -999;
    let my = -999;
    let pointerActive = false;
    let visible = true;
    let disposed = false;
    let lastDrawTime = 0;

    const img = new window.Image();
    img.decoding = 'async';
    img.src = '/portrait.webp';
    img.onload = () => {
      if (disposed) return;
      const w = Math.floor(CANVAS_W / STEP);
      const h = Math.floor(CANVAS_H / STEP);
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
          const X = x * STEP + 3;
          const Y = y * STEP + 3;
          dots.push({
            x: X,
            y: Y,
            px: X + (Math.random() - 0.5) * (calm ? 0 : 48),
            py: Y + (Math.random() - 0.5) * (calm ? 0 : 48),
            vx: 0,
            vy: 0,
            r: 1.05 + 2.25 * v,
            v,
            bucket,
            seed: x * 13 + y * 7,
          });
        }
      }
      setReady(true);
    };

    const drawRawFrame = (scan: number, glyphTick: number) => {
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.font = '700 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let i = 0; i < dots.length; i += 1) {
        const o = dots[i]!;
        let near = 0;
        let pushX = 0;
        let pushY = 0;
        if (pointerActive && !calm) {
          const dx = o.x - mx;
          const dy = o.y - my;
          const dist = Math.hypot(dx, dy) || 1;
          near = Math.max(0, 1 - dist / BRUSH_RADIUS);
          if (near > 0) {
            const ease = near * near;
            pushX = (dx / dist) * ease * 24;
            pushY = (dy / dist) * ease * 24;
          }
        }
        const springK = pointerActive ? 0.16 : 0.2;
        o.vx = (o.vx + (o.x + pushX - o.px) * springK) * 0.72;
        o.vy = (o.vy + (o.y + pushY - o.py) * springK) * 0.72;
        o.px += o.vx;
        o.py += o.vy;

        const isRed = near > 0.35 || Math.abs(o.y - scan) < 4.5;
        const rampIdx = Math.min(
          ASCII_RAMP.length - 1,
          Math.floor(o.v * ASCII_RAMP.length)
        );
        const ch =
          near > 0.25
            ? GLYPHS[(o.seed + glyphTick) % GLYPHS.length] ?? '0'
            : ASCII_RAMP[rampIdx] ?? '.';
        if (ch === ' ') continue;
        ctx.fillStyle = isRed ? '#ff2b24' : BUCKET_COLORS[o.bucket]!;
        ctx.fillText(ch, o.px, o.py);
      }
    };

    const drawStaticFrame = () => {
      if (modeRef.current === 'raw') {
        drawRawFrame(-999, 0);
        return;
      }
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      for (let i = 0; i < dots.length; i += 1) {
        const o = dots[i]!;
        ctx.fillStyle = BUCKET_COLORS[o.bucket]!;
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const onMove = (e: PointerEvent) => {
      if (calm) return;
      const rect = canvas.getBoundingClientRect();
      mx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * CANVAS_W;
      my = ((e.clientY - rect.top) / Math.max(1, rect.height)) * CANVAS_H;
      pointerActive = true;
    };

    const onLeave = () => {
      mx = -999;
      my = -999;
      pointerActive = false;
    };

    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onMove);
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('pointercancel', onLeave);

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    io.observe(canvas);

    const bucketDots: Dot[][] = Array.from({ length: BUCKETS }, () => []);
    const redDots: Dot[] = [];
    const codeGlyphs: { dot: Dot; ch: string; red: boolean }[] = [];
    let startTime = -1;
    let lastStaticMode: PortraitMode | null = null;

    const unsubscribe = subscribeToMasterTicker((timeSec) => {
      if (!visible || dots.length === 0) return;

      if (calm) {
        if (lastStaticMode !== modeRef.current) {
          lastStaticMode = modeRef.current;
          drawStaticFrame();
        }
        return;
      }

      if (startTime < 0) startTime = timeSec;
      const settling = timeSec - startTime < 0.7;
      const minInterval = pointerActive || settling ? 0.016 : 0.032;
      if (timeSec - lastDrawTime < minInterval) return;
      lastDrawTime = timeSec;

      const tMs = timeSec * 1000;
      const scan = (tMs / 9) % 820 - 140;
      const glyphTick = Math.floor(tMs / 110);

      if (modeRef.current === 'raw') {
        drawRawFrame(scan, glyphTick);
        return;
      }

      for (let b = 0; b < BUCKETS; b += 1) bucketDots[b]!.length = 0;
      redDots.length = 0;
      codeGlyphs.length = 0;

      for (let i = 0; i < dots.length; i += 1) {
        const o = dots[i]!;
        let near = 0;
        let pushX = 0;
        let pushY = 0;

        if (pointerActive) {
          const dx = o.x - mx;
          const dy = o.y - my;
          const dist = Math.hypot(dx, dy) || 1;
          near = Math.max(0, 1 - dist / BRUSH_RADIUS);
          if (near > 0) {
            const ease = near * near;
            const force = ease * 32;
            pushX = (dx / dist) * force - (dy / dist) * ease * 9;
            pushY = (dy / dist) * force + (dx / dist) * ease * 9;
          }
        }

        const wave = Math.sin(tMs / 900 + o.x / 58 + o.y / 44) * 0.85;
        const springK = pointerActive ? 0.16 : 0.2;
        o.vx = (o.vx + (o.x + pushX - o.px) * springK) * 0.72;
        o.vy = (o.vy + (o.y + wave + pushY - o.py) * springK) * 0.72;
        o.px += o.vx;
        o.py += o.vy;

        const isRed = near > 0.45 || Math.abs(o.y - scan) < 4.5;
        if (near > 0.18) {
          const idx = (o.seed + glyphTick) % GLYPHS.length;
          codeGlyphs.push({
            dot: o,
            ch: GLYPHS[idx] ?? '0',
            red: isRed,
          });
        } else if (isRed) {
          redDots.push(o);
        } else {
          bucketDots[o.bucket]!.push(o);
        }
      }

      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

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
        ctx.fillStyle = '#ff2b24';
        ctx.beginPath();
        for (let j = 0; j < redDots.length; j += 1) {
          const o = redDots[j]!;
          ctx.moveTo(o.px + o.r, o.py);
          ctx.arc(o.px, o.py, o.r, 0, Math.PI * 2);
        }
        ctx.fill();
      }

      if (codeGlyphs.length > 0) {
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let j = 0; j < codeGlyphs.length; j += 1) {
          const item = codeGlyphs[j]!;
          ctx.fillStyle = item.red ? '#ff2b24' : BUCKET_COLORS[item.dot.bucket]!;
          ctx.fillText(item.ch, item.dot.px, item.dot.py);
        }
      }
    });

    return () => {
      disposed = true;
      unsubscribe();
      io.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('pointercancel', onLeave);
    };
  }, []);

  return (
    <div style={{ position: 'relative', width: '100%', aspectRatio: '452 / 532' }}>
      {!ready && (
        <Image
          src="/portrait.webp"
          alt="Portrait of Bhavik"
          width={CANVAS_W}
          height={CANVAS_H}
          loading="eager"
          sizes="164px"
          style={{
            width: '100%',
            height: 'auto',
            display: 'block',
            filter: 'grayscale(1) contrast(1.16)',
          }}
        />
      )}
      <canvas
        ref={canvasRef}
        className={className}
        width={CANVAS_W}
        height={CANVAS_H}
        aria-label="Interactive pixelated portrait of Bhavik"
        style={{
          width: '100%',
          height: 'auto',
          display: 'block',
          cursor: 'crosshair',
          touchAction: 'pan-y',
          opacity: ready ? 1 : 0,
          position: ready ? 'relative' : 'absolute',
          inset: 0,
        }}
      />
    </div>
  );
}
