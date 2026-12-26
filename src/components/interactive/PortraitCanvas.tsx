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
  heat: number;
  bucket: number;
  seed: number;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  strength: number;
  active: boolean;
}

const CANVAS_W = 452;
const CANVAS_H = 532;
const STEP = 7;
const BUCKETS = 12;
const BASE_RADIUS = 88;
const MAX_VELOCITY_RADIUS = 148;
const EYE_LINE_Y = Math.round(CANVAS_H * 0.36);
const GLYPHS = '012479{};<>#/=()[]+';
// ASCII character density ramp for RAW mode (sparse -> dense)
const ASCII_RAMP = ' .:-=+*#%@';

const BUCKET_RGB: readonly [number, number, number][] = Array.from(
  { length: BUCKETS },
  (_, i) => {
    const v = i / (BUCKETS - 1);
    const l = Math.round(48 + 207 * v);
    return [l, l, l];
  }
);

const BUCKET_COLORS = BUCKET_RGB.map(([r, g, b]) => `rgb(${r},${g},${b})`);

function blendToRed(bucket: number, amount: number): string {
  const [r0, g0, b0] = BUCKET_RGB[bucket] ?? [200, 200, 200];
  const t = Math.max(0, Math.min(1, amount));
  const r = Math.round(r0 + (255 - r0) * t);
  const g = Math.round(g0 + (43 - g0) * t);
  const b = Math.round(b0 + (36 - b0) * t);
  return `rgb(${r},${g},${b})`;
}

export type PortraitMode = 'render' | 'raw';

/**
 * Pixelated monochrome portrait with spring-damped liquid hover physics,
 * velocity-scaled wake, radial click ripple, subtle eye-bar tracking,
 * and RENDER / RAW modes.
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
    let pmx = -999;
    let pmy = -999;
    let mvx = 0;
    let mvy = 0;
    let cursorSpeed = 0;
    let pointerActive = false;

    let visible = true;
    let pageHidden = typeof document !== 'undefined' ? document.hidden : false;
    let disposed = false;
    let lastDrawTime = -1;
    let eyeBarY = EYE_LINE_Y;
    let eyeBarAlpha = 0.72;

    const ripple: Ripple = {
      x: CANVAS_W / 2,
      y: EYE_LINE_Y,
      radius: 0,
      maxRadius: Math.hypot(CANVAS_W, CANVAS_H) * 0.75,
      strength: 0,
      active: false,
    };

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
            px: X + (Math.random() - 0.5) * (calm ? 0 : 40),
            py: Y + (Math.random() - 0.5) * (calm ? 0 : 40),
            vx: 0,
            vy: 0,
            r: 1.05 + 2.25 * v,
            v,
            heat: 0,
            bucket,
            seed: x * 13 + y * 7,
          });
        }
      }
      setReady(true);
    };

    const drawRawFrame = (
      barY: number,
      glyphTick: number,
      dtScale: number,
      brushRadius: number,
      forceAmp: number
    ) => {
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.font = '700 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const invSigma2 = 1 / (2 * (brushRadius * 0.48) ** 2);
      const damping = Math.pow(0.76, dtScale);

      for (let i = 0; i < dots.length; i += 1) {
        const o = dots[i]!;
        let near = 0;
        let targetHeat = 0;
        let pushX = 0;
        let pushY = 0;

        if (pointerActive && !calm) {
          const dx = o.x - mx;
          const dy = o.y - my;
          const dist2 = dx * dx + dy * dy;
          if (dist2 < brushRadius * brushRadius) {
            const dist = Math.sqrt(dist2) || 1;
            // Smooth Gaussian falloff eliminates the hard hollow ring
            const bell = Math.exp(-dist2 * invSigma2);
            const t = 1 - dist / brushRadius;
            near = bell * t * t * (3 - 2 * t);
            const repel = near * forceAmp;
            pushX += (dx / dist) * repel + mvx * near * 0.24;
            pushY += (dy / dist) * repel + mvy * near * 0.24;
            targetHeat = Math.max(targetHeat, Math.min(1, near * 1.65));
          }
        }

        if (ripple.active && !calm) {
          const rdx = o.x - ripple.x;
          const rdy = o.y - ripple.y;
          const rDist = Math.hypot(rdx, rdy) || 1;
          const ringDelta = rDist - ripple.radius;
          if (Math.abs(ringDelta) < 42) {
            const ringFalloff =
              Math.exp(-(ringDelta * ringDelta) / (2 * 18 * 18)) *
              ripple.strength;
            pushX += (rdx / rDist) * ringFalloff * 9.5;
            pushY += (rdy / rDist) * ringFalloff * 9.5;
            targetHeat = Math.max(targetHeat, ringFalloff * 1.25);
          }
        }

        const springK = (pointerActive ? 0.14 : 0.12) * dtScale;
        o.vx = (o.vx + (o.x + pushX - o.px) * springK) * damping;
        o.vy = (o.vy + (o.y + pushY - o.py) * springK) * damping;
        o.px += o.vx * dtScale;
        o.py += o.vy * dtScale;

        const barDist = Math.abs(o.y - barY);
        if (barDist < 5.2 && !calm) {
          targetHeat = Math.max(targetHeat, (1 - barDist / 5.2) * eyeBarAlpha);
        }

        o.heat += (targetHeat - o.heat) * Math.min(1, 0.16 * dtScale);

        const rampIdx = Math.min(
          ASCII_RAMP.length - 1,
          Math.floor(o.v * ASCII_RAMP.length)
        );
        const ch =
          o.heat > 0.24
            ? GLYPHS[(o.seed + glyphTick) % GLYPHS.length] ?? '0'
            : ASCII_RAMP[rampIdx] ?? '.';
        if (ch === ' ') continue;
        ctx.fillStyle =
          o.heat > 0.04 ? blendToRed(o.bucket, o.heat) : BUCKET_COLORS[o.bucket]!;
        ctx.fillText(ch, o.px, o.py);
      }
    };

    const drawStaticFrame = () => {
      if (modeRef.current === 'raw') {
        drawRawFrame(-999, 0, 1, BASE_RADIUS, 0);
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
      // Subtle static red eye-bar accent
      ctx.fillStyle = 'rgba(255, 43, 36, 0.35)';
      ctx.fillRect(0, EYE_LINE_Y - 1, CANVAS_W, 2);
    };

    const getCanvasCoords = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * CANVAS_W,
        y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * CANVAS_H,
      };
    };

    const onMove = (e: PointerEvent) => {
      if (calm) return;
      const { x, y } = getCanvasCoords(e);
      if (pointerActive && pmx > -900) {
        const dvx = x - pmx;
        const dvy = y - pmy;
        mvx = mvx * 0.65 + dvx * 0.35;
        mvy = mvy * 0.65 + dvy * 0.35;
        const instSpeed = Math.hypot(dvx, dvy);
        cursorSpeed = Math.min(42, cursorSpeed * 0.7 + instSpeed * 0.3);
      } else {
        mvx = 0;
        mvy = 0;
      }
      pmx = x;
      pmy = y;
      mx = x;
      my = y;
      pointerActive = true;
    };

    const onDown = (e: PointerEvent) => {
      if (calm) return;
      const { x, y } = getCanvasCoords(e);
      mx = x;
      my = y;
      pmx = x;
      pmy = y;
      pointerActive = true;
      ripple.x = x;
      ripple.y = y;
      ripple.radius = 6;
      ripple.strength = 1;
      ripple.active = true;
    };

    const onLeave = () => {
      mx = -999;
      my = -999;
      pmx = -999;
      pmy = -999;
      mvx = 0;
      mvy = 0;
      pointerActive = false;
    };

    const onVisibilityChange = () => {
      pageHidden = document.hidden;
      if (!pageHidden) {
        // Prevent spring dt spike after returning from a backgrounded tab
        lastDrawTime = -1;
      }
    };

    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('pointercancel', onLeave);
    document.addEventListener('visibilitychange', onVisibilityChange);

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
        if (visible) {
          lastDrawTime = -1;
        }
      },
      { threshold: 0.01 }
    );
    io.observe(canvas);

    const bucketDots: Dot[][] = Array.from({ length: BUCKETS }, () => []);
    const tintedDots: { dot: Dot; radius: number; heat: number }[] = [];
    const codeGlyphs: { dot: Dot; ch: string; heat: number }[] = [];
    let startTime = -1;
    let lastStaticMode: PortraitMode | null = null;

    const unsubscribe = subscribeToMasterTicker((timeSec) => {
      if (!visible || pageHidden || dots.length === 0) return;

      if (calm) {
        if (lastStaticMode !== modeRef.current) {
          lastStaticMode = modeRef.current;
          drawStaticFrame();
        }
        return;
      }

      if (startTime < 0) startTime = timeSec;
      const settling = timeSec - startTime < 0.9;
      const minInterval =
        pointerActive || ripple.active || settling ? 0.014 : 0.028;
      if (lastDrawTime >= 0 && timeSec - lastDrawTime < minInterval) return;

      const dtSec =
        lastDrawTime < 0 ? 0.016 : Math.min(0.05, timeSec - lastDrawTime);
      lastDrawTime = timeSec;
      const dtScale = dtSec / 0.016;

      // Decay cursor velocity smoothly so wake coasts to rest naturally
      cursorSpeed *= Math.pow(0.86, dtScale);
      mvx *= Math.pow(0.82, dtScale);
      mvy *= Math.pow(0.82, dtScale);

      const speedNorm = Math.min(1, cursorSpeed / 26);
      const brushRadius =
        BASE_RADIUS + (MAX_VELOCITY_RADIUS - BASE_RADIUS) * speedNorm;
      const forceAmp = 11 + speedNorm * 11;

      // Advance click radial pulse wave
      if (ripple.active) {
        ripple.radius += 340 * dtSec;
        ripple.strength = Math.max(0, 1 - ripple.radius / ripple.maxRadius);
        if (ripple.radius >= ripple.maxRadius || ripple.strength <= 0.01) {
          ripple.active = false;
        }
      }

      const tMs = timeSec * 1000;
      const glyphTick = Math.floor(tMs / 105);

      // Subtle red eye-bar: gently tracks pointer Y on hover, returns to eyes when idle
      const idleDrift = Math.sin(tMs / 1800) * 6;
      const targetBarY = pointerActive
        ? EYE_LINE_Y + (my - EYE_LINE_Y) * 0.28
        : EYE_LINE_Y + idleDrift;
      const targetBarAlpha = pointerActive
        ? 0.88 + Math.sin(tMs / 240) * 0.1
        : 0.48 + Math.sin(tMs / 1600) * 0.12;
      eyeBarY += (targetBarY - eyeBarY) * Math.min(1, 0.08 * dtScale);
      eyeBarAlpha += (targetBarAlpha - eyeBarAlpha) * Math.min(1, 0.08 * dtScale);

      if (modeRef.current === 'raw') {
        drawRawFrame(eyeBarY, glyphTick, dtScale, brushRadius, forceAmp);
        return;
      }

      for (let b = 0; b < BUCKETS; b += 1) bucketDots[b]!.length = 0;
      tintedDots.length = 0;
      codeGlyphs.length = 0;

      const brushR2 = brushRadius * brushRadius;
      const invSigma2 = 1 / (2 * (brushRadius * 0.48) ** 2);
      const damping = Math.pow(0.76, dtScale);

      for (let i = 0; i < dots.length; i += 1) {
        const o = dots[i]!;
        let near = 0;
        let rippleBoost = 0;
        let targetHeat = 0;
        let pushX = 0;
        let pushY = 0;

        if (pointerActive) {
          const dx = o.x - mx;
          const dy = o.y - my;
          const dist2 = dx * dx + dy * dy;
          if (dist2 < brushR2) {
            const dist = Math.sqrt(dist2) || 1;
            // Soft Gaussian + smoothstep falloff avoids any sharp hollow ring
            const bell = Math.exp(-dist2 * invSigma2);
            const t = 1 - dist / brushRadius;
            near = bell * t * t * (3 - 2 * t);
            const repel = near * forceAmp;
            // Gentle liquid parting + slight velocity wake drag + subtle swirl
            pushX += (dx / dist) * repel - (dy / dist) * near * 3.2 + mvx * near * 0.28;
            pushY += (dy / dist) * repel + (dx / dist) * near * 3.2 + mvy * near * 0.28;
            targetHeat = Math.max(targetHeat, Math.min(1, near * 1.55));
          }
        }

        if (ripple.active) {
          const rdx = o.x - ripple.x;
          const rdy = o.y - ripple.y;
          const rDist = Math.hypot(rdx, rdy) || 1;
          const ringDelta = rDist - ripple.radius;
          if (Math.abs(ringDelta) < 42) {
            const ringFalloff =
              Math.exp(-(ringDelta * ringDelta) / (2 * 18 * 18)) *
              ripple.strength;
            pushX += (rdx / rDist) * ringFalloff * 11;
            pushY += (rdy / rDist) * ringFalloff * 11;
            rippleBoost = ringFalloff;
            targetHeat = Math.max(targetHeat, ringFalloff * 1.2);
          }
        }

        const wave = Math.sin(tMs / 950 + o.x / 58 + o.y / 44) * 0.72;
        const springK = (pointerActive ? 0.14 : 0.12) * dtScale;
        o.vx = (o.vx + (o.x + pushX - o.px) * springK) * damping;
        o.vy = (o.vy + (o.y + wave + pushY - o.py) * springK) * damping;
        o.px += o.vx * dtScale;
        o.py += o.vy * dtScale;

        const barDist = Math.abs(o.y - eyeBarY);
        if (barDist < 5.2) {
          targetHeat = Math.max(targetHeat, (1 - barDist / 5.2) * eyeBarAlpha);
        }

        o.heat += (targetHeat - o.heat) * Math.min(1, 0.16 * dtScale);

        const radius = o.r * (1 + near * 0.24 + rippleBoost * 0.35);

        if (o.heat > 0.36) {
          const idx = (o.seed + glyphTick) % GLYPHS.length;
          codeGlyphs.push({
            dot: o,
            ch: GLYPHS[idx] ?? '0',
            heat: o.heat,
          });
        } else if (o.heat > 0.06 || rippleBoost > 0.08 || near > 0.08) {
          tintedDots.push({ dot: o, radius, heat: o.heat });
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

      for (let j = 0; j < tintedDots.length; j += 1) {
        const item = tintedDots[j]!;
        ctx.fillStyle = blendToRed(item.dot.bucket, item.heat);
        ctx.beginPath();
        ctx.arc(item.dot.px, item.dot.py, item.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (codeGlyphs.length > 0) {
        ctx.font = 'bold 10.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let j = 0; j < codeGlyphs.length; j += 1) {
          const item = codeGlyphs[j]!;
          ctx.fillStyle = blendToRed(item.dot.bucket, Math.min(1, item.heat * 1.15));
          ctx.fillText(item.ch, item.dot.px, item.dot.py);
        }
      }
    });

    return () => {
      disposed = true;
      unsubscribe();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('pointercancel', onLeave);
    };
  }, []);

  return (
    <div
      data-no-cursor-trail="true"
      style={{ position: 'relative', width: '100%', aspectRatio: '452 / 532' }}
    >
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
