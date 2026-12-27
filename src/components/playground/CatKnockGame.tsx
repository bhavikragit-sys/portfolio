'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { PETS, getPetColor } from '@/data/pets';
import {
  drawDraftingBackdrop,
  prefersReducedMotion,
  readBestScore,
  writeBestScore,
} from './types';
import {
  playCeramicBreak,
  playClink,
  playGlassShatter,
  playMiss,
  playSpark,
  playSwat,
} from './sfx';
import styles from './PlaygroundModal.module.scss';

const W = 640;
const H = 400;
const SHELF_Y = 260;
const FLOOR_Y = 382;
const FIXED_DT = 1 / 60;
const GRAVITY = 940;

type Material = 'ceramic' | 'glass' | 'electro';

interface ShelfItem {
  id: number;
  label: string;
  price: number;
  mat: Material;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  angle: number;
  omega: number;
  hp: number;
  maxHp: number;
  broken: boolean;
  onShelf: boolean;
  color: string;
  accent: string;
  mass: number;
  isAmmo?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatingBill {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface RoomDef {
  name: string;
  shelfRight: number;
  items: Omit<
    ShelfItem,
    'id' | 'vx' | 'vy' | 'angle' | 'omega' | 'broken' | 'onShelf' | 'y' | 'hp'
  >[];
}

const ROOMS: readonly RoomDef[] = [
  {
    name: 'KITCHEN COUNTER',
    shelfRight: 520,
    items: [
      { label: 'MUG', price: 12, mat: 'ceramic', x: 132, w: 22, h: 24, maxHp: 2, color: '#ece9e1', accent: '#f97316', mass: 1.0, isAmmo: true },
      { label: 'GLASS', price: 18, mat: 'glass', x: 218, w: 18, h: 36, maxHp: 1, color: '#22d3ee', accent: '#ece9e1', mass: 0.7 },
      { label: 'TEAPOT', price: 45, mat: 'ceramic', x: 266, w: 30, h: 32, maxHp: 2, color: '#f5f0e6', accent: '#fda4af', mass: 1.3 },
      { label: 'WINE', price: 65, mat: 'glass', x: 322, w: 16, h: 50, maxHp: 1, color: '#35f26a', accent: '#fef08a', mass: 0.9 },
      { label: 'BOWL', price: 24, mat: 'ceramic', x: 364, w: 34, h: 18, maxHp: 2, color: '#ece9e1', accent: '#22d3ee', mass: 1.0 },
      { label: 'TOASTER', price: 110, mat: 'electro', x: 422, w: 46, h: 36, maxHp: 2, color: '#8d8a84', accent: '#fbbf24', mass: 1.8 },
    ],
  },
  {
    name: 'DEV DESK',
    shelfRight: 540,
    items: [
      { label: 'COFFEE', price: 14, mat: 'ceramic', x: 128, w: 22, h: 24, maxHp: 2, color: '#ece9e1', accent: '#f97316', mass: 1.0, isAmmo: true },
      { label: 'LAMP', price: 55, mat: 'glass', x: 204, w: 22, h: 48, maxHp: 1, color: '#fbbf24', accent: '#fef08a', mass: 0.85 },
      { label: 'SPEAKER', price: 95, mat: 'electro', x: 252, w: 28, h: 44, maxHp: 2, color: '#374151', accent: '#22d3ee', mass: 1.3 },
      { label: 'LAPTOP', price: 280, mat: 'electro', x: 312, w: 54, h: 38, maxHp: 2, color: '#9ca3af', accent: '#35f26a', mass: 1.7 },
      { label: 'MONITOR', price: 320, mat: 'electro', x: 400, w: 62, h: 52, maxHp: 2, color: '#6b7280', accent: '#22d3ee', mass: 2.0 },
      { label: 'VASE', price: 42, mat: 'glass', x: 484, w: 18, h: 42, maxHp: 1, color: '#a855f7', accent: '#ece9e1', mass: 0.75 },
    ],
  },
  {
    name: 'LIVING ROOM',
    shelfRight: 530,
    items: [
      { label: 'MUG', price: 16, mat: 'ceramic', x: 130, w: 22, h: 24, maxHp: 2, color: '#ece9e1', accent: '#f97316', mass: 1.0, isAmmo: true },
      { label: 'PLANT', price: 38, mat: 'ceramic', x: 210, w: 26, h: 42, maxHp: 2, color: '#f97316', accent: '#35f26a', mass: 1.1 },
      { label: 'FRAME', price: 52, mat: 'glass', x: 264, w: 28, h: 40, maxHp: 1, color: '#d1d5db', accent: '#fda4af', mass: 0.8 },
      { label: 'URN', price: 140, mat: 'ceramic', x: 320, w: 28, h: 54, maxHp: 2, color: '#22d3ee', accent: '#fef08a', mass: 1.25 },
      { label: 'ROUTER', price: 120, mat: 'electro', x: 378, w: 42, h: 24, maxHp: 2, color: '#4b5563', accent: '#35f26a', mass: 1.1 },
      { label: 'TV', price: 380, mat: 'electro', x: 438, w: 68, h: 50, maxHp: 2, color: '#52525b', accent: '#fbbf24', mass: 2.1 },
    ],
  },
];

interface ReceiptRow {
  label: string;
  count: number;
  unitPrice: number;
}

export function CatKnockGame({ onBestChange }: { onBestChange: (best: number) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onBestRef = useRef(onBestChange);
  const [hud, setHud] = useState({
    score: 0,
    best: 0,
    combo: 0,
    room: ROOMS[0]!.name,
    swipesLeft: 1,
    afterBat: false,
  });
  const [receipt, setReceipt] = useState<{
    rows: ReceiptRow[];
    total: number;
    best: number;
    combo: number;
    room: string;
  } | null>(null);
  const [status, setStatus] = useState<'playing' | 'paused' | 'over'>('playing');
  const [isTouch, setIsTouch] = useState(false);

  const statusRef = useRef<'playing' | 'paused' | 'over'>('playing');
  const restartRef = useRef<() => void>(() => {});
  const roomIdxRef = useRef(0);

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

  const handleNextRoom = useCallback(() => {
    roomIdxRef.current = (roomIdxRef.current + 1) % ROOMS.length;
    restartRef.current();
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

    const calm = prefersReducedMotion();
    const catPet = PETS.cat;
    const idleFrame = catPet.frames.idle[0] ?? [];
    const swatFrame = catPet.frames.chase[0] ?? idleFrame;

    let best = readBestScore('knock');
    let items: ShelfItem[] = [];
    let particles: Particle[] = [];
    let bills: FloatingBill[] = [];
    let brokenList: ShelfItem[] = [];
    let shelfRight = 520;
    let roomName = ROOMS[0]!.name;

    let score = 0;
    let combo = 0;
    let maxCombo = 0;
    let swipesLeft = 1;
    let afterBatGranted = false;
    let hasSwiped = false;
    let settleTimer = 0;
    let catSwatTimer = 0;
    let hitstop = 0;
    let slowMoTimer = 0;
    let slowMoScale = 1;
    let shake = 0;
    let flashAlpha = 0;
    let animTime = 0;

    let dragging = false;
    let dragStart = { x: 0, y: 0 };
    let dragCurr = { x: 0, y: 0 };

    const syncHud = () => {
      if (score > best) {
        best = writeBestScore('knock', score);
        onBestRef.current(best);
      }
      setHud({
        score,
        best,
        combo,
        room: roomName,
        swipesLeft,
        afterBat: afterBatGranted && swipesLeft > 0,
      });
    };

    const spawnParticles = (x: number, y: number, color: string, count: number, speed = 150) => {
      for (let i = 0; i < count; i += 1) {
        const ang = Math.random() * Math.PI * 2;
        const spd = (0.35 + Math.random() * 0.85) * speed;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 40,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 10,
          size: 2 + Math.random() * 3.5,
          color,
          life: 0.45 + Math.random() * 0.45,
          maxLife: 0.9,
        });
      }
    };

    const breakItem = (it: ShelfItem) => {
      if (it.broken) return;
      it.broken = true;
      brokenList.push(it);
      combo += 1;
      if (combo > maxCombo) maxCombo = combo;
      const mult = combo >= 4 ? 1.5 : combo >= 2 ? 1.25 : 1;
      const val = Math.round(it.price * mult);
      score += val;

      bills.push({
        x: it.x + it.w / 2,
        y: it.y,
        text: `+$${val}`,
        color: it.price >= 100 ? '#fbbf24' : '#35f26a',
        life: 1.0,
      });

      if (it.mat === 'glass') {
        playGlassShatter();
        spawnParticles(it.x + it.w / 2, it.y + it.h / 2, it.color, 18, 190);
        spawnParticles(it.x + it.w / 2, it.y + it.h / 2, '#ece9e1', 8, 140);
      } else if (it.mat === 'electro') {
        playSpark();
        spawnParticles(it.x + it.w / 2, it.y + it.h / 2, '#fbbf24', 18, 220);
        spawnParticles(it.x + it.w / 2, it.y + it.h / 2, '#22d3ee', 10, 170);
        spawnParticles(it.x + it.w / 2, it.y + it.h / 2, '#6b7280', 10, 130);
      } else {
        playCeramicBreak();
        spawnParticles(it.x + it.w / 2, it.y + it.h / 2, it.color, 14, 160);
        spawnParticles(it.x + it.w / 2, it.y + it.h / 2, it.accent, 6, 130);
      }

      if (!calm) {
        shake = Math.min(6, it.price >= 100 ? 5.5 : 2.8);
        if (it.price >= 100) {
          hitstop = 0.04;
          slowMoTimer = 0.65;
          slowMoScale = 0.28;
          flashAlpha = 0.25;
        }
      }

      // Grant 1 bonus after-bat swipe once the first break occurs
      if (!afterBatGranted) {
        afterBatGranted = true;
        swipesLeft = 1;
      }
      syncHud();
    };

    const damageItem = (it: ShelfItem, impactSpeed: number) => {
      if (it.broken) return;
      const threshold = it.mat === 'glass' ? 90 : it.mat === 'ceramic' ? 145 : 170;
      if (impactSpeed < threshold) {
        playClink();
        return;
      }
      it.hp -= impactSpeed > threshold * 1.65 ? 2 : 1;
      if (it.hp <= 0) {
        breakItem(it);
      } else {
        playClink();
        spawnParticles(it.x + it.w / 2, it.y + it.h / 2, '#ece9e1', 4, 80);
      }
    };

    const buildReceipt = () => {
      const map = new Map<string, ReceiptRow>();
      for (const b of brokenList) {
        const cur = map.get(b.label);
        if (cur) cur.count += 1;
        else map.set(b.label, { label: b.label, count: 1, unitPrice: b.price });
      }
      setReceipt({
        rows: [...map.values()],
        total: score,
        best,
        combo: maxCombo,
        room: roomName,
      });
    };

    const loadRoom = (idx: number) => {
      const def = ROOMS[idx % ROOMS.length]!;
      roomName = def.name;
      shelfRight = def.shelfRight;
      items = def.items.map((raw, i) => ({
        ...raw,
        id: i + 1,
        y: SHELF_Y - raw.h,
        vx: 0,
        vy: 0,
        angle: 0,
        omega: 0,
        hp: raw.maxHp,
        broken: false,
        onShelf: true,
      }));
      particles = [];
      bills = [];
      brokenList = [];
      score = 0;
      combo = 0;
      maxCombo = 0;
      swipesLeft = 1;
      afterBatGranted = false;
      hasSwiped = false;
      settleTimer = 0;
      catSwatTimer = 0;
      hitstop = 0;
      slowMoTimer = 0;
      slowMoScale = 1;
      shake = 0;
      flashAlpha = 0;
      dragging = false;
      setReceipt(null);
      statusRef.current = 'playing';
      setStatus('playing');
      syncHud();
    };

    restartRef.current = () => loadRoom(roomIdxRef.current);
    loadRoom(roomIdxRef.current);

    const launchPowerVector = () => {
      const rawDx = dragCurr.x - dragStart.x;
      const rawDy = dragCurr.y - dragStart.y;
      // Forgiving short flicks: always bias slightly forward (right) & up
      const dx = Math.max(24, rawDx > 0 ? rawDx : Math.abs(rawDx) * 0.8 + 40);
      const dy = Math.min(-24, rawDy < 0 ? rawDy : -Math.max(40, Math.abs(rawDy) * 0.6));
      const mag = Math.min(180, Math.hypot(dx, dy));
      const norm = mag / Math.max(1, Math.hypot(dx, dy));
      const power = Math.max(0.28, mag / 155);
      return {
        vx: dx * norm * 4.4,
        vy: dy * norm * 3.1,
        power,
      };
    };

    const getCanvasPos = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / Math.max(1, rect.width)) * W,
        y: ((clientY - rect.top) / Math.max(1, rect.height)) * H,
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'touch' && e.button !== 0) return;
      if (statusRef.current !== 'playing' || swipesLeft <= 0) return;
      canvas.setPointerCapture?.(e.pointerId);
      const p = getCanvasPos(e.clientX, e.clientY);
      dragging = true;
      dragStart = p;
      dragCurr = p;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      dragCurr = getCanvasPos(e.clientX, e.clientY);
    };

    const onPointerUp = () => {
      if (!dragging) return;
      dragging = false;
      if (statusRef.current !== 'playing' || swipesLeft <= 0) return;
      const dist = Math.hypot(dragCurr.x - dragStart.x, dragCurr.y - dragStart.y);
      if (dist < 10) return;

      const { vx, vy, power } = launchPowerVector();
      const targetAmmo =
        items.find((it) => it.isAmmo && !it.broken) ??
        items.find((it) => !it.broken && it.onShelf);
      if (!targetAmmo) return;

      targetAmmo.vx += vx;
      targetAmmo.vy += vy * 0.65;
      targetAmmo.omega += (vx / 260) * 1.4;
      targetAmmo.onShelf = false;
      hasSwiped = true;
      swipesLeft -= 1;
      catSwatTimer = 0.28;
      settleTimer = 0;
      playSwat();
      spawnParticles(
        targetAmmo.x,
        targetAmmo.y + targetAmmo.h * 0.5,
        '#fef08a',
        Math.round(5 + power * 6),
        110
      );
      syncHud();
    };

    const onTouchMovePrevent = (e: TouchEvent) => {
      e.preventDefault();
    };

    const autoPause = () => {
      dragging = false;
      if (statusRef.current === 'playing') {
        statusRef.current = 'paused';
        setStatus('paused');
      }
    };

    const onVisibility = () => {
      if (document.hidden) autoPause();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ') {
        e.preventDefault();
        if (statusRef.current === 'over' && !e.repeat) {
          handleNextRoom();
        }
        return;
      }
      const lower = e.key.toLowerCase();
      if (lower === 'p' && !e.repeat && statusRef.current !== 'over') {
        const next = statusRef.current === 'paused' ? 'playing' : 'paused';
        statusRef.current = next;
        setStatus(next);
      } else if (lower === 'r' && !e.repeat) {
        if (statusRef.current !== 'playing' || e.shiftKey) {
          handleNextRoom();
        }
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('touchmove', onTouchMovePrevent, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', autoPause);
    document.addEventListener('visibilitychange', onVisibility);

    const stepPhysics = (dt: number) => {
      // Integrate motion
      for (const it of items) {
        if (it.broken) continue;
        const onSurface = it.x + it.w > 40 && it.x < shelfRight;
        if (!onSurface) it.onShelf = false;

        if (!it.onShelf) {
          it.vy += GRAVITY * dt;
        }
        it.x += it.vx * dt;
        it.y += it.vy * dt;
        it.angle += it.omega * dt;

        // Shelf collision & center-of-mass tipping
        if (onSurface && it.y + it.h >= SHELF_Y && it.y < SHELF_Y + 18 && it.vy >= 0) {
          const impactVy = it.vy;
          it.y = SHELF_Y - it.h;
          if (impactVy > 110) damageItem(it, impactVy);
          if (it.broken) continue;
          it.vy = 0;
          it.onShelf = true;
          it.vx *= 0.9;
          it.omega *= 0.72;
          if (Math.abs(it.angle) < 0.45) {
            it.angle *= 0.85;
          } else {
            // Tip over
            it.omega += Math.sign(it.angle) * 4.5 * dt;
          }
        }

        // Tip off right edge of shelf
        const comX = it.x + it.w * 0.5;
        if (comX > shelfRight && it.y + it.h <= SHELF_Y + 4 && it.onShelf) {
          it.onShelf = false;
          it.omega += 2.6 * dt;
        }

        // Floor impact (guaranteed break if dropped hard)
        if (it.y + it.h >= FLOOR_Y) {
          it.y = FLOOR_Y - it.h;
          const impact = Math.max(Math.abs(it.vy), Math.abs(it.vx) * 0.6);
          if (impact > 120) {
            damageItem(it, impact * 1.4);
          }
          it.vy *= -0.18;
          it.vx *= 0.72;
          it.omega *= 0.6;
        }

        // Right wall bounce
        if (it.x + it.w > W - 18) {
          const impact = Math.abs(it.vx);
          it.x = W - 18 - it.w;
          it.vx *= -0.45;
          if (impact > 120) damageItem(it, impact);
        }
        if (it.x < 18) {
          it.x = 18;
          it.vx *= -0.45;
        }
      }

      // Item-to-item AABB impulse + torque transfer (chain reactions!)
      for (let i = 0; i < items.length; i += 1) {
        const a = items[i]!;
        if (a.broken) continue;
        for (let j = i + 1; j < items.length; j += 1) {
          const b = items[j]!;
          if (b.broken) continue;
          const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
          const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
          if (overlapX > 0 && overlapY > 0) {
            const relVx = a.vx - b.vx;
            const relVy = a.vy - b.vy;
            const impactSpd = Math.hypot(relVx, relVy);

            if (overlapX < overlapY) {
              const dir = a.x < b.x ? -1 : 1;
              a.x += dir * overlapX * 0.5;
              b.x -= dir * overlapX * 0.5;

              // Transfer momentum with slight amplification so chain reactions feel juicy
              const totalMass = a.mass + b.mass;
              const jImp = ((1 + 0.68) * (a.vx - b.vx)) / totalMass;
              a.vx -= jImp * b.mass * 0.85;
              b.vx += jImp * a.mass * 1.08;
              a.onShelf = false;
              b.onShelf = false;

              // Center-of-mass torque: high hit tips tall items forward!
              const hitY = (Math.max(a.y, b.y) + Math.min(a.y + a.h, b.y + b.h)) * 0.5;
              const bRelH = (b.y + b.h * 0.5 - hitY) / Math.max(10, b.h * 0.5);
              b.omega -= dir * (0.8 + Math.max(0, bRelH) * 2.2) * (impactSpd / 180);
              a.omega += dir * 0.6 * (impactSpd / 200);

              if (impactSpd > 85) {
                damageItem(a, impactSpd * 0.9);
                damageItem(b, impactSpd * 1.05);
                if (!a.broken && !b.broken) playClink();
              }
            } else {
              const dir = a.y < b.y ? -1 : 1;
              a.y += dir * overlapY * 0.5;
              b.y -= dir * overlapY * 0.5;
              const avgVy = (a.vy + b.vy) * 0.5;
              a.vy = avgVy;
              b.vy = avgVy;
              if (impactSpd > 105) {
                damageItem(a, impactSpd);
                damageItem(b, impactSpd);
              }
            }
          }
        }
      }
    };

    let rafId = 0;
    let last = performance.now();
    let accum = 0;

    const loop = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      if (statusRef.current === 'playing' && !document.hidden) {
        animTime += rawDt;
        catSwatTimer = Math.max(0, catSwatTimer - rawDt);
        flashAlpha = Math.max(0, flashAlpha - rawDt * 2.2);

        if (hitstop > 0) {
          hitstop = Math.max(0, hitstop - rawDt);
        } else {
          if (slowMoTimer > 0) {
            slowMoTimer = Math.max(0, slowMoTimer - rawDt);
            slowMoScale += (1 - slowMoScale) * Math.min(1, rawDt * 5);
          } else {
            slowMoScale = 1;
          }
          const scaledDt = rawDt * slowMoScale;
          accum += scaledDt;
          while (accum >= FIXED_DT) {
            stepPhysics(FIXED_DT);
            accum -= FIXED_DT;
          }

          // Check scene settle
          if (hasSwiped && swipesLeft <= 0) {
            const anyMoving = items.some(
              (it) =>
                !it.broken &&
                (Math.abs(it.vx) > 10 || Math.abs(it.vy) > 12 || Math.abs(it.omega) > 0.25)
            );
            const allBroken = items.every((it) => it.broken);
            if (!anyMoving || allBroken) {
              settleTimer += rawDt;
              if (settleTimer > (allBroken ? 0.55 : 0.95)) {
                if (brokenList.length === 0) playMiss();
                statusRef.current = 'over';
                setStatus('over');
                buildReceipt();
                syncHud();
              }
            } else {
              settleTimer = 0;
            }
          }
        }
      }

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const pt = particles[i]!;
        pt.vy += 460 * rawDt;
        pt.x += pt.vx * rawDt;
        pt.y += pt.vy * rawDt;
        pt.rot += pt.vrot * rawDt;
        pt.life -= rawDt;
        if (pt.life <= 0) particles.splice(i, 1);
      }
      for (let i = bills.length - 1; i >= 0; i -= 1) {
        const b = bills[i]!;
        b.y -= 34 * rawDt;
        b.life -= rawDt;
        if (b.life <= 0) bills.splice(i, 1);
      }
      shake = Math.max(0, shake - rawDt * 22);

      // Render
      ctx.save();
      if (!calm && shake > 0.1) {
        ctx.translate(
          (Math.random() - 0.5) * shake * 2,
          (Math.random() - 0.5) * shake * 2
        );
      }

      drawDraftingBackdrop(ctx, W, H);

      // Room label
      ctx.font = '700 8.5px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(236, 233, 225, 0.34)';
      ctx.textAlign = 'left';
      ctx.fillText(roomName, 20, 22);

      // Shelf surface & support bracket
      ctx.fillStyle = '#181818';
      ctx.fillRect(40, SHELF_Y, shelfRight - 40, 12);
      ctx.strokeStyle = 'rgba(236, 233, 225, 0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(40.5, SHELF_Y + 0.5, shelfRight - 41, 11);
      // Floor line
      ctx.fillStyle = 'rgba(236, 233, 225, 0.25)';
      ctx.fillRect(0, FLOOR_Y, W, 1);

      // CAT sprite perched on left side of shelf
      const frame = catSwatTimer > 0 ? swatFrame : idleFrame;
      if (frame.length > 0) {
        const px = 3.2;
        const ox = 54;
        const oy = SHELF_Y - frame.length * px;
        for (let r = 0; r < frame.length; r += 1) {
          const row = frame[r]!;
          for (let c = 0; c < row.length; c += 1) {
            const ch = row[c] ?? '.';
            if (ch === '.') continue;
            ctx.fillStyle = getPetColor('cat', ch);
            ctx.fillRect(ox + c * px, oy + r * px, px, px);
          }
        }
      }

      // Swipe trajectory preview arc + 3-tier power indicator
      if (dragging && swipesLeft > 0) {
        const { vx, vy, power } = launchPowerVector();
        const ammo = items.find((it) => it.isAmmo && !it.broken) ?? items.find((it) => !it.broken);
        if (ammo) {
          const sx = ammo.x + ammo.w * 0.5;
          const sy = ammo.y + ammo.h * 0.5;
          const pCol = power > 0.72 ? '#ff2b24' : power > 0.42 ? '#fbbf24' : '#35f26a';
          ctx.save();
          ctx.strokeStyle = pCol;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 5]);
          ctx.beginPath();
          for (let step = 0; step <= 14; step += 1) {
            const t = step * 0.045;
            const px = sx + vx * t;
            const py = sy + vy * 0.65 * t + 0.5 * GRAVITY * t * t;
            if (step === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();

          // Power meter bar near cat
          ctx.fillStyle = 'rgba(255,255,255,0.14)';
          ctx.fillRect(54, SHELF_Y + 22, 60, 4);
          ctx.fillStyle = pCol;
          ctx.fillRect(54, SHELF_Y + 22, Math.round(60 * power), 4);
        }
      } else if (!hasSwiped && statusRef.current === 'playing') {
        const pulse = 0.35 + Math.sin(animTime * 4) * 0.25;
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = `rgba(254, 240, 138, ${pulse.toFixed(2)})`;
        ctx.fillText('SWIPE RIGHT → TO SWAT THE MUG', W / 2, 162);
      }

      // Items
      for (const it of items) {
        if (it.broken) continue;
        ctx.save();
        ctx.translate(it.x + it.w / 2, it.y + it.h / 2);
        ctx.rotate(it.angle);
        ctx.fillStyle = it.color;
        ctx.fillRect(-it.w / 2, -it.h / 2, it.w, it.h);
        ctx.fillStyle = it.accent;
        ctx.fillRect(-it.w / 2 + 2, -it.h / 2 + 2, it.w - 4, 4);
        ctx.strokeStyle = '#0a0a0a';
        ctx.lineWidth = 1;
        ctx.strokeRect(-it.w / 2 + 0.5, -it.h / 2 + 0.5, it.w - 1, it.h - 1);
        // Crack overlay when damaged
        if (it.hp < it.maxHp) {
          ctx.strokeStyle = '#0a0a0a';
          ctx.beginPath();
          ctx.moveTo(-it.w * 0.2, -it.h * 0.4);
          ctx.lineTo(0, 0);
          ctx.lineTo(it.w * 0.25, it.h * 0.35);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Shards & dust
      for (const pt of particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.fillStyle = pt.color;
        ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size);
        ctx.restore();
      }

      // Floating price bills
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      for (const b of bills) {
        ctx.globalAlpha = Math.max(0, b.life);
        ctx.fillStyle = b.color;
        ctx.fillText(b.text, b.x, b.y);
      }
      ctx.globalAlpha = 1;

      if (!calm && flashAlpha > 0.01) {
        ctx.fillStyle = `rgba(236, 233, 225, ${flashAlpha.toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('touchmove', onTouchMovePrevent);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', autoPause);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [handleNextRoom]);

  return (
    <div className={styles.gameShell}>
      <div className={styles.hud}>
        <div className={styles.hudGroup}>
          <span className={styles.hudItem}>
            DAMAGE<strong>${hud.score}</strong>
          </span>
          <span className={`${styles.hudItem} ${styles.hudGreen}`}>
            BEST<strong>${hud.best}</strong>
          </span>
        </div>
        <div className={styles.hudGroup}>
          <span className={styles.hudItem}>
            {hud.afterBat ? (
              <strong style={{ color: '#fef08a' }}>AFTER-BAT!</strong>
            ) : (
              <>
                SWIPES<strong>{hud.swipesLeft}</strong>
              </>
            )}
          </span>
          <span className={`${styles.hudItem} ${styles.hudGreen}`}>
            COMBO<strong>x{Math.max(1, hud.combo)}</strong>
          </span>
        </div>
      </div>

      <div className={styles.canvasWrap}>
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          style={{ touchAction: 'none', overscrollBehavior: 'contain' }}
          tabIndex={0}
        />
        {status === 'paused' && (
          <div className={styles.overlayMsg}>
            <div className={styles.overlayTitle}>PAUSED</div>
            <div className={styles.overlaySub}>Press P to resume</div>
            <button
              type="button"
              className={styles.playBtn}
              onClick={() => {
                statusRef.current = 'playing';
                setStatus('playing');
              }}
            >
              RESUME
            </button>
          </div>
        )}
        {status === 'over' && receipt && (
          <div className={styles.overlayMsg}>
            <div
              style={{
                width: 'min(270px, 90%)',
                border: '1px solid rgba(236,233,225,0.45)',
                background: '#0a0a0a',
                padding: '12px 14px',
                fontFamily: 'var(--font-mono), monospace',
                fontSize: 10,
                textAlign: 'left',
              }}
            >
              <div
                style={{
                  borderBottom: '1px dashed rgba(255,255,255,0.28)',
                  paddingBottom: 6,
                  marginBottom: 8,
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                <strong style={{ color: '#f97316' }}>RECEIPT</strong>
                <span style={{ color: '#8d8a84' }}>{receipt.room}</span>
              </div>
              {receipt.rows.length === 0 ? (
                <div style={{ color: '#8d8a84', padding: '4px 0' }}>
                  No items broken. Try harder!
                </div>
              ) : (
                receipt.rows.map((r) => (
                  <div
                    key={r.label}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '2px 0',
                      color: '#ece9e1',
                    }}
                  >
                    <span>
                      {r.count}x {r.label}
                    </span>
                    <span>${r.count * r.unitPrice}</span>
                  </div>
                ))
              )}
              <div
                style={{
                  borderTop: '1px dashed rgba(255,255,255,0.28)',
                  marginTop: 8,
                  paddingTop: 6,
                  display: 'flex',
                  justifyContent: 'space-between',
                  color: '#fbbf24',
                  fontWeight: 700,
                }}
              >
                <span>YOU OWE</span>
                <span>${receipt.total}</span>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: 3,
                  color: '#8d8a84',
                  fontSize: 9,
                }}
              >
                <span>COMBO x{Math.max(1, receipt.combo)}</span>
                <span>BEST ${receipt.best}</span>
              </div>
            </div>
            <button type="button" className={styles.playBtn} onClick={handleNextRoom}>
              NEXT ROOM
            </button>
          </div>
        )}
      </div>

      <div className={styles.legend}>
        <span>
          {isTouch
            ? 'DRAG RIGHT & RELEASE TO SWAT'
            : 'DRAG & RELEASE TO SWAT · P PAUSE · R RETRY'}
        </span>
        {status !== 'over' && (
          <button
            type="button"
            className={styles.pauseBtn}
            onClick={() => {
              const next = statusRef.current === 'paused' ? 'playing' : 'paused';
              statusRef.current = next;
              setStatus(next);
            }}
          >
            {status === 'paused' ? 'RESUME' : 'PAUSE'}
          </button>
        )}
      </div>
    </div>
  );
}
