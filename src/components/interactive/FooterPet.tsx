'use client';

import { useEffect, useRef, useState } from 'react';
import { PETS, PET_TABS, type PetId } from '@/data/pets';
import { subscribeToMasterTicker } from '@/lib/motion/ticker';

const PET_STORAGE_KEY = 'portfolio_pet_id';

const PIXEL_COLORS: Record<string, string> = {
  r: '#ff2b24',
  d: '#a81a15',
  k: '#ff6e68',
  w: '#ece9e1',
};

const PX = 3;
const STRIP_H = 34;

export function FooterPet() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [petId, setPetId] = useState<PetId>('cat');
  const petIdRef = useRef<PetId>('cat');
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
    let frameTimer = 0;
    let frameIdx = 0;

    const unsubscribe = subscribeToMasterTicker((timeSec) => {
      if (!visible) return;
      const dt = lastTime > 0 ? Math.min(0.05, timeSec - lastTime) : 0;
      lastTime = timeSec;

      const pet = PETS[petIdRef.current];
      const spriteW = pet.width * PX;
      const maxX = Math.max(0, width - spriteW - 8);

      if (!calm) {
        x += dir * (pet.walkSpeed * 3.1) * dt;
        if (x >= maxX) {
          x = maxX;
          dir = -1;
        } else if (x <= 8) {
          x = 8;
          dir = 1;
        }
      }

      const frames = calm ? pet.frames.idle : pet.frames.walk;
      if (!frames || frames.length === 0) return;

      const interval = calm ? pet.frameInterval.idle : pet.frameInterval.walk;
      frameTimer += dt * 1000;
      if (frameTimer >= Math.max(120, interval)) {
        frameTimer = 0;
        frameIdx = (frameIdx + 1) % frames.length;
      }

      const frame = frames[frameIdx % frames.length];
      if (!frame || frame.length === 0) return;

      ctx.clearRect(0, 0, width, STRIP_H);

      const h = frame.length;
      const w = frame[0]?.length ?? 0;
      const drawY = STRIP_H - h * PX;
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

  const cyclePet = () => {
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
        onClick={cyclePet}
        aria-label={`Patrolling ${activeLabel}. Tap to switch pet.`}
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
