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
  bucket: number;
  ch: string;
  a: number;
}

const CANVAS_W = 452;
const CANVAS_H = 532;
const GLYPHS = '01XYZ';
const BUCKETS = 12;

// Precomputed grayscale palette for batched Canvas2D fills (identical look, 10x faster)
const BUCKET_COLORS = Array.from({ length: BUCKETS }, (_, i) => {
  const v = i / (BUCKETS - 1);
  const l = Math.round(45 + 210 * v);
  return `rgb(${l},${l},${l})`;
});

export function PortraitCanvas({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isNarrow = window.innerWidth < 1100;
    const step = isNarrow ? 10 : 7;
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
      const w = Math.floor(CANVAS_W / step);
      const h = Math.floor(CANVAS_H / step);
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
          const X = x * step + 3;
          const Y = y * step + 3;
          dots.push({
            x: X,
            y: Y,
            // Tighter initial scatter so the face snaps into sharp focus quickly
            px: X + (Math.random() - 0.5) * (calm ? 0 : 72),
            py: Y + (Math.random() - 0.5) * (calm ? 0 : 72),
            vx: 0,
            vy: 0,
            r: 1 + (isNarrow ? 2.5 : 2.3) * v,
            bucket,
            ch: GLYPHS[(x * 7 + y * 3) % GLYPHS.length] ?? '0',
            a: Math.min(1, (h - y) / 14),
          });
        }
      }
      setReady(true);
    };

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
      my = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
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
    canvas.addEventListener('pointerup', onLeave);

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    io.observe(canvas);

    // Pre-allocated bucket arrays to avoid per-frame GC allocations
    const bucketDots: Dot[][] = Array.from({ length: BUCKETS }, () => []);
    const redDots: Dot[] = [];
    const charDots: { dot: Dot; red: boolean }[] = [];

    const startTimeRef = { value: -1 };

    const unsubscribe = subscribeToMasterTicker((timeSec) => {
      if (!visible || dots.length === 0) return;
      if (startTimeRef.value < 0) startTimeRef.value = timeSec;
      const settling = timeSec - startTimeRef.value < 0.7;

      // Full 60fps during initial settle or active hover; throttled when calm & idle
      const minInterval = pointerActive || settling ? 0.016 : isNarrow ? 0.05 : 0.033;
      if (timeSec - lastDrawTime < minInterval) return;
      lastDrawTime = timeSec;

      const tMs = timeSec * 1000;
      const scan = (tMs / 9) % 800 - 130;

      for (let b = 0; b < BUCKETS; b += 1) bucketDots[b]!.length = 0;
      redDots.length = 0;
      charDots.length = 0;

      for (let i = 0; i < dots.length; i += 1) {
        const o = dots[i]!;
        let near = 0;
        let pushX = 0;
        let pushY = 0;

        if (pointerActive) {
          const dx = o.x - mx;
          const dy = o.y - my;
          const q = Math.hypot(dx, dy) || 1;
          near = Math.max(0, 1 - q / 90);
          if (near > 0) {
            pushX = (dx / q) * near * 22;
            pushY = (dy / q) * near * 22;
          }
        }

        const wave = calm ? 0 : Math.sin(tMs / 900 + o.x / 60 + o.y / 45) * 0.9;
        o.vx = (o.vx + (o.x + pushX - o.px) * 0.19) * 0.72;
        o.vy = (o.vy + (o.y + wave + pushY - o.py) * 0.19) * 0.72;
        o.px += o.vx;
        o.py += o.vy;

        const isRed = near > 0.55 || (!calm && Math.abs(o.y - scan) < 5);
        if (near > 0.35) {
          charDots.push({ dot: o, red: isRed });
        } else if (isRed) {
          redDots.push(o);
        } else {
          bucketDots[o.bucket]!.push(o);
        }
      }

      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.globalAlpha = 1;

      // Batched fills per grayscale bucket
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

      // Red scan line & hot dots in a single fill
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

      // Glyph characters near pointer
      if (charDots.length > 0) {
        ctx.font = 'bold 10px monospace';
        for (let j = 0; j < charDots.length; j += 1) {
          const item = charDots[j]!;
          ctx.fillStyle = item.red ? '#ff2b24' : BUCKET_COLORS[item.dot.bucket]!;
          ctx.fillText(item.dot.ch, item.dot.px - 3, item.dot.py + 3);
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
      canvas.removeEventListener('pointerup', onLeave);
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
          sizes="(max-width: 860px) 260px, 250px"
          style={{
            width: '100%',
            height: 'auto',
            display: 'block',
            opacity: 0.72,
            filter: 'grayscale(1) contrast(1.1)',
          }}
        />
      )}
      <canvas
        ref={canvasRef}
        className={className}
        width={CANVAS_W}
        height={CANVAS_H}
        tabIndex={0}
        role="img"
        aria-label="Portrait of Bhavik that turns into dots and characters on hover"
        style={{
          display: 'block',
          width: '100%',
          height: 'auto',
          opacity: ready ? 1 : 0,
          position: ready ? 'relative' : 'absolute',
          inset: 0,
        }}
      />
    </div>
  );
}
