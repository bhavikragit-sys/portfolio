'use client';

import { useEffect, useRef, useState } from 'react';
import { PETS, PET_TABS, PIXEL_COLORS, type PetId } from '@/data/pets';
import { subscribeToMasterTicker } from '@/lib/motion/ticker';

const PET_STORAGE_KEY = 'portfolio_pet_id';
const PX = 2.5;
const STRIP_H = 38;
const DEADZONE_PX = 14;
const TURN_COOLDOWN_SEC = 0.25;

export function FooterPet() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [petId, setPetId] = useState<PetId>('cat');
  const petIdRef = useRef<PetId>('cat');
  const lastTapRef = useRef(0);
  const ballRef = useRef<{ active: boolean; x: number; hopTicks: number }>({
    active: false,
    x: 0,
    hopTicks: 0,
  });
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobile(mq.matches);
    const t = window.setTimeout(sync, 0);
    mq.addEventListener('change', sync);
    return () => {
      window.clearTimeout(t);
      mq.removeEventListener('change', sync);
    };
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(PET_STORAGE_KEY) as PetId | null;
      if (saved && saved in PETS) {
        petIdRef.current = saved;
        const t = window.setTimeout(() => setPetId(saved), 0);
        return () => window.clearTimeout(t);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!isMobile) return;
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = Math.max(240, wrap.clientWidth || 320);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = Math.max(240, wrap.clientWidth || 320);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(STRIP_H * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${STRIP_H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    let visible = true;
    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    io.observe(canvas);

    let x = 24;
    let dir: 1 | -1 = 1;
    let lastTime = 0;
    let lastTurnSec = -1;
    let frameTimer = 0;
    let frameIdx = 0;

    const unsubscribe = subscribeToMasterTicker((timeSec) => {
      if (!visible) return;
      const dt = lastTime > 0 ? Math.min(0.05, timeSec - lastTime) : 0;
      lastTime = timeSec;

      const pet = PETS[petIdRef.current];
      const spriteW = pet.width * PX;
      const maxX = Math.max(0, width - spriteW - 8);
      const ball = ballRef.current;

      if (!calm) {
        if (ball.active) {
          ball.x = Math.max(12, Math.min(width - 12, ball.x));
          const petCenter = x + spriteW / 2;
          const diff = ball.x - petCenter;
          const clampedTargetX = Math.max(
            8,
            Math.min(maxX, ball.x - spriteW / 2)
          );
          const atEdgeOnBallSide =
            (x <= 9 && ball.x <= petCenter) ||
            (x >= maxX - 1 && ball.x >= petCenter);

          if (
            Math.abs(diff) <= DEADZONE_PX ||
            Math.abs(clampedTargetX - x) <= 2 ||
            atEdgeOnBallSide
          ) {
            ball.active = false;
            ball.hopTicks = 2;
          } else {
            const desiredDir: 1 | -1 = diff >= 0 ? 1 : -1;
            if (
              desiredDir !== dir &&
              timeSec - lastTurnSec >= TURN_COOLDOWN_SEC
            ) {
              dir = desiredDir;
              lastTurnSec = timeSec;
            }
            x = Math.max(8, Math.min(maxX, x + dir * (pet.chaseSpeed * 2.8) * dt));
          }
        } else {
          x += dir * (pet.walkSpeed * 2.8) * dt;
          if (x >= maxX) {
            x = maxX;
            dir = -1;
          } else if (x <= 8) {
            x = 8;
            dir = 1;
          }
        }
      }

      const frames = calm
        ? pet.frames.idle
        : ball.active
          ? pet.frames.chase
          : pet.frames.walk;
      if (!frames || frames.length === 0) return;

      const interval = calm
        ? pet.frameInterval.idle
        : ball.active
          ? pet.frameInterval.chase
          : pet.frameInterval.walk;
      frameTimer += dt * 1000;
      if (frameTimer >= Math.max(95, interval)) {
        frameTimer = 0;
        frameIdx = (frameIdx + 1) % frames.length;
        if (ball.hopTicks > 0) ball.hopTicks -= 1;
      }

      const frame = frames[frameIdx % frames.length];
      if (!frame || frame.length === 0) return;

      ctx.clearRect(0, 0, width, STRIP_H);

      // Draw tiny 2x2 red pixel ball along the hairline when double-tapped
      if (ball.active) {
        ctx.fillStyle = '#ff2b24';
        ctx.fillRect(Math.round(ball.x), STRIP_H - 4, 3, 3);
      }

      const h = frame.length;
      const w = frame[0]?.length ?? 0;
      const hopY = !calm && ball.hopTicks > 0 ? -ball.hopTicks * 3 : 0;
      const drawY = STRIP_H - h * PX + hopY;
      const drawX = Math.round(x);

      for (let r = 0; r < h; r += 1) {
        const row = frame[r];
        if (!row) continue;
        for (let c = 0; c < w; c += 1) {
          const ch = row[c] ?? '.';
          if (ch === '.') continue;
          const dc = dir === 1 ? c : w - 1 - c;
          ctx.fillStyle = PIXEL_COLORS[ch] ?? '#ff2b24';
          ctx.fillRect(drawX + dc * PX, drawY + r * PX, PX - 0.5, PX - 0.5);
        }
      }
    });

    return () => {
      unsubscribe();
      ro.disconnect();
      io.disconnect();
    };
  }, [isMobile]);

  const handleTap = (e: React.MouseEvent<HTMLButtonElement>) => {
    const now = performance.now();
    const isDoubleTap = now - lastTapRef.current < 320;
    lastTapRef.current = now;

    if (isDoubleTap && wrapRef.current) {
      const rect = wrapRef.current.getBoundingClientRect();
      const targetX = Math.max(
        16,
        Math.min(rect.width - 16, e.clientX - rect.left)
      );
      ballRef.current = { active: true, x: targetX, hopTicks: 0 };
      return;
    }

    const idx = PET_TABS.findIndex((p) => p.id === petIdRef.current);
    const next = PET_TABS[(idx + 1) % PET_TABS.length]!.id;
    petIdRef.current = next;
    setPetId(next);
    try {
      window.localStorage.setItem(PET_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  if (!isMobile) return null;

  const activeLabel = PETS[petId].title;

  return (
    <div ref={wrapRef} className="footer-pet-rail">
      <button
        type="button"
        onClick={handleTap}
        aria-label={`Patrolling ${activeLabel}. Tap to switch pet, double-tap to throw a ball.`}
        style={{
          display: 'block',
          width: '100%',
          height: `${STRIP_H}px`,
          padding: 0,
          background: 'transparent',
          border: 0,
          touchAction: 'manipulation',
        }}
      >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          style={{ display: 'block', width: '100%', height: `${STRIP_H}px` }}
        />
      </button>
    </div>
  );
}
