'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { PETS, getPetColor } from '@/data/pets';
import { isSfxMuted, unlockSfx } from './sfx';
import {
  prefersReducedMotion,
  readBestScore,
  writeBestScore,
} from './types';
import styles from './ArcadeModal.module.scss';

interface Props {
  onBestChange: (score: number) => void;
}

interface Item {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  price: number;
  col: string;
  vx: number;
  vy: number;
  air: boolean;
  dead: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  col: string;
}

interface Pop {
  x: number;
  y: number;
  v: string;
  life: number;
}

interface Drag {
  a: { x: number; y: number };
  b: { x: number; y: number };
}

interface State {
  room: number;
  swiped: boolean;
  afterBatReady: boolean;
  afterBatUsed: boolean;
  broken: number;
  done: boolean;
  bill: number;
  still: number;
  slow: number;
  shake: number;
  fx: Particle[];
  pops: Pop[];
  items: Item[];
}

const ROOM_NAMES = ['CLASSIC', 'DEV DESK', 'KITCHEN'] as const;

const SHELVES: ReadonlyArray<readonly [number, number, number]> = [
  [20, 314, 130],
  [56, 350, 250],
  [0, 400, 375],
];

export function CatKnockGame({ onBestChange }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onBestRef = useRef(onBestChange);
  const pausedRef = useRef(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    onBestRef.current = onBestChange;
  }, [onBestChange]);

  const togglePause = useCallback(() => {
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = 400 * dpr;
    canvas.height = 400 * dpr;

    let best = readBestScore('knock');
    let last = 0;
    let raf = 0;
    let drag: Drag | null = null;
    let roomIdx = 0;
    let ac: AudioContext | null = null;
    let s: State;
    const calm = prefersReducedMotion();

    function beep(f: number, len: number, type?: OscillatorType) {
      if (isSfxMuted() || !ac) return;
      try {
        const o = ac.createOscillator();
        const g = ac.createGain();
        const t = ac.currentTime;
        o.type = type || 'square';
        o.frequency.setValueAtTime(f, t);
        o.frequency.exponentialRampToValueAtTime(f / 3, t + len);
        g.gain.setValueAtTime(0.06, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + len);
        o.connect(g).connect(ac.destination);
        o.start(t);
        o.stop(t + len);
      } catch {
        // ignore audio errors
      }
    }

    function reset(nextRoom = false) {
      if (nextRoom) roomIdx = (roomIdx + 1) % ROOM_NAMES.length;
      const it = (
        name: string,
        cx: number,
        shelf: number,
        w: number,
        h: number,
        price: number,
        col: string
      ): Item => ({
        name,
        x: cx,
        y: (SHELVES[shelf]?.[2] ?? 0) - h / 2,
        w,
        h,
        price,
        col,
        vx: 0,
        vy: 0,
        air: false,
        dead: false,
      });

      const rooms: Item[][] = [
        [
          it('Mug', 75, 0, 18, 20, 12, '#f5f0e6'),
          it('Book', 150, 0, 12, 34, 20, '#60a5fa'),
          it('Book', 172, 0, 12, 30, 20, '#a78bfa'),
          it('Plant', 213, 0, 24, 30, 45, '#22c55e'),
          it('Lamp', 291, 0, 20, 40, 80, '#fbbf24'),
          it('Clock', 133, 1, 26, 26, 60, '#f87171'),
          it('Vase', 294, 1, 20, 38, 150, '#e879f9'),
          it('Frame', 331, 1, 26, 30, 35, '#d6d3d1'),
          it('Fishbowl', 343, 2, 36, 30, 120, '#38bdf8'),
          it('TV', 66, 2, 60, 44, 400, '#64748b'),
        ],
        [
          it('Coffee Cup', 75, 0, 18, 20, 15, '#f5f0e6'),
          it('Keycap Jar', 142, 0, 18, 26, 55, '#a78bfa'),
          it('Headphones', 184, 0, 24, 26, 120, '#94a3b8'),
          it('Router', 238, 0, 28, 22, 85, '#38bdf8'),
          it('Desk Lamp', 292, 0, 20, 40, 90, '#fbbf24'),
          it('Phone', 130, 1, 16, 28, 180, '#60a5fa'),
          it('Mini Monitor', 274, 1, 36, 30, 220, '#64748b'),
          it('Webcam', 326, 1, 18, 22, 70, '#cbd5e1'),
          it('Speaker', 346, 2, 26, 38, 140, '#78716c'),
          it('Ultrawide', 78, 2, 72, 42, 480, '#475569'),
        ],
        [
          it('Mug', 75, 0, 18, 20, 12, '#f5f0e6'),
          it('Glass Jar', 136, 0, 18, 28, 28, '#bae6fd'),
          it('Plate Stack', 184, 0, 28, 20, 42, '#ece9e1'),
          it('Spice Tin', 232, 0, 18, 24, 22, '#f97316'),
          it('Kettle', 286, 0, 26, 30, 75, '#f87171'),
          it('Bowl', 132, 1, 28, 20, 30, '#38bdf8'),
          it('Toaster', 268, 1, 30, 26, 95, '#d6d3d1'),
          it('Pitcher', 324, 1, 22, 34, 65, '#7dd3fc'),
          it('Blender', 340, 2, 26, 42, 150, '#a78bfa'),
          it('Microwave', 74, 2, 64, 40, 360, '#64748b'),
        ],
      ];

      s = {
        room: roomIdx,
        swiped: false,
        afterBatReady: false,
        afterBatUsed: false,
        broken: 0,
        done: false,
        bill: 0,
        still: 0,
        slow: 0,
        shake: 0,
        fx: [],
        pops: [],
        items: rooms[roomIdx] ?? rooms[0]!,
      };
    }

    function point(e: PointerEvent) {
      const r = canvas!.getBoundingClientRect();
      return {
        x: ((e.clientX - r.left) / r.width) * 400,
        y: ((e.clientY - r.top) / r.height) * 400,
      };
    }

    function aim() {
      const d = drag!;
      const dx = d.b.x - d.a.x;
      const dy = d.b.y - d.a.y;
      const k = Math.min(1, 150 / (Math.hypot(dx, dy) || 1));
      return { x: dx * k * 5, y: Math.min(0, dy * k * 3) };
    }

    function smash(o: Item) {
      if (o.dead) return;
      o.dead = true;
      s.broken++;
      if (s.swiped && !s.afterBatUsed) s.afterBatReady = true;
      s.bill += o.price;
      s.pops.push({
        x: Math.max(40, Math.min(360, o.x)),
        y: o.y,
        v: o.name + ' $' + o.price,
        life: 1.2,
      });
      for (let i = 0; i < 20; i++) {
        s.fx.push({
          x: o.x,
          y: o.y,
          vx: Math.random() * 240 - 120,
          vy: -Math.random() * 220,
          life: 0.8,
          col: o.col,
        });
      }
      s.shake = 0.2;
      if (o.price >= 100) s.slow = 0.6;
      beep(o.price >= 100 ? 180 : 700, 0.3, o.price >= 100 ? 'sawtooth' : 'square');
    }

    function step(t: number) {
      if (pausedRef.current) return;
      if (s.slow > 0) {
        s.slow -= t;
        t *= 0.3;
      }
      s.shake = Math.max(0, s.shake - t);
      for (const p of s.fx) {
        p.x += p.vx * t;
        p.y += p.vy * t;
        p.vy += 600 * t;
        p.life -= t;
      }
      for (const p of s.pops) {
        p.y -= 18 * t;
        p.life -= t;
      }
      s.fx = s.fx.filter((p) => p.life > 0);
      s.pops = s.pops.filter((p) => p.life > 0);

      const live = s.items.filter((o) => !o.dead);
      for (const o of live) {
        const bottom = o.y + o.h / 2;
        if (
          !o.air &&
          !SHELVES.some(
            ([a, b, y]) => Math.abs(bottom - y) < 2 && o.x >= a && o.x <= b
          )
        ) {
          o.air = true;
        }
        if (o.air) {
          o.vy += 700 * t;
        } else {
          o.vx -= Math.sign(o.vx) * Math.min(Math.abs(o.vx), 60 * t);
        }
        o.x += o.vx * t;
        o.y += o.vy * t;
        if (o.x < o.w / 2 || o.x > 400 - o.w / 2) {
          o.x = Math.max(o.w / 2, Math.min(400 - o.w / 2, o.x));
          o.vx *= -0.5;
        }
        if (o.air && o.vy > 0) {
          for (const [a, b, y] of SHELVES) {
            if (
              o.x >= a &&
              o.x <= b &&
              bottom <= y + 1 &&
              o.y + o.h / 2 >= y
            ) {
              const v = o.vy;
              o.y = y - o.h / 2;
              o.vy = 0;
              o.air = false;
              if (v > (y > 360 ? 190 : 260)) smash(o);
              break;
            }
          }
        }
      }

      for (let i = 0; i < live.length; i++) {
        for (let j = i + 1; j < live.length; j++) {
          const a = live[i];
          const b = live[j];
          if (!a || !b || a.dead || b.dead) continue;
          const ox = (a.w + b.w) / 2 - Math.abs(a.x - b.x);
          const oy = (a.h + b.h) / 2 - Math.abs(a.y - b.y);
          if (ox <= 0 || oy <= 0) continue;
          const hit = Math.hypot(a.vx - b.vx, a.vy - b.vy);
          if (hit < 15) continue;
          const dir = a.x < b.x ? 1 : -1;
          if (Math.abs(a.vy - b.vy) > 200) {
            const low = a.y > b.y ? a : b;
            const up = low === a ? b : a;
            low.vx += (low.x > up.x ? 1 : -1) * 220;
            up.vx += (up.x > low.x ? 1 : -1) * 120;
            up.vy = -120;
            up.air = true;
            smash(low);
          } else {
            const av = a.vx;
            const bv = b.vx;
            a.vx = bv * 0.9 + av * 0.15;
            b.vx = av * 0.9 + bv * 0.15;
            a.x -= (dir * ox) / 2;
            b.x += (dir * ox) / 2;
            beep(300, 0.05, 'triangle');
          }
          if (hit > 330) {
            smash(a.price > b.price ? b : a);
          }
        }
      }

      if (s.swiped && !s.done) {
        s.still = s.items.some((o) => !o.dead && (o.air || Math.abs(o.vx) > 8))
          ? 0
          : s.still + t;
        if (s.still > 0.8) {
          s.done = true;
          if (s.bill > best) {
            best = writeBestScore('knock', s.bill);
            onBestRef.current(best);
          }
        }
      }
    }

    function box(col: string, a: number, b: number, w: number, h: number) {
      ctx!.fillStyle = col;
      ctx!.fillRect(a, b, w, h);
    }

    function text(
      v: string,
      a: number,
      y: number,
      n: number,
      col = '#ece9e1',
      al: CanvasTextAlign = 'center'
    ) {
      ctx!.fillStyle = col;
      ctx!.font = '600 ' + n + 'px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx!.textAlign = al;
      ctx!.fillText(v, a, y);
    }

    function drawItemSprite(o: Item) {
      const hw = o.w / 2;
      const hh = o.h / 2;
      const w = o.w;
      const h = o.h;
      switch (o.name) {
        case 'Mug':
        case 'Coffee Cup':
          // Handle on right
          box('#d6d3c9', hw - 3, -hh + 6, 4, 8);
          box('#0a0a0a', hw - 2, -hh + 8, 2, 4);
          // Cream mug body
          box('#f5f0e6', -hw, -hh + 3, w - 3, h - 3);
          box('#d6d3c9', -hw + w - 6, -hh + 3, 3, h - 3);
          // Dark coffee rim + highlight
          box('#4a2c1d', -hw + 2, -hh + 3, w - 7, 3);
          box('#ffffff', -hw + 2, -hh + 7, 2, 9);
          // Tiny steam pixel
          box('rgba(236,233,225,0.45)', -hw + 5, -hh, 2, 2);
          box('rgba(236,233,225,0.28)', -hw + 8, -hh - 2, 2, 2);
          break;
        case 'Book':
          // Main cover
          box(o.col, -hw, -hh, w, h);
          // Spine shadow on left
          box('rgba(0,0,0,0.28)', -hw, -hh, 3, h);
          // Page edge highlight on right
          box('#ece9e1', hw - 2, -hh + 2, 2, h - 4);
          // Title bands
          box('rgba(255,255,255,0.55)', -hw + 4, -hh + 5, w - 7, 2);
          box('rgba(255,255,255,0.35)', -hw + 4, -hh + 9, w - 8, 2);
          box('rgba(255,255,255,0.35)', -hw + 4, hh - 7, w - 7, 2);
          break;
        case 'Plant':
          // Layered pixel leaves
          box('#15803d', -hw + 5, -hh + 2, w - 10, 12);
          box('#22c55e', -hw + 2, -hh + 6, w - 4, 9);
          box('#4ade80', -hw + 6, -hh, 4, 6);
          box('#4ade80', hw - 10, -hh + 2, 4, 6);
          box('#16a34a', -hw, -hh + 9, 5, 5);
          box('#16a34a', hw - 5, -hh + 9, 5, 5);
          // Terracotta pot rim & base
          box('#c2410c', -hw + 3, hh - 13, w - 6, 4);
          box('#9a3412', -hw + 5, hh - 9, w - 10, 9);
          box('#ea580c', -hw + 5, hh - 9, 3, 8);
          break;
        case 'Lamp':
        case 'Desk Lamp':
          // Base & slim stand
          box('#525252', -hw + 4, hh - 4, w - 8, 4);
          box('#a3a3a3', -2, -hh + 14, 4, h - 18);
          // Glowing amber shade
          box('#fbbf24', -hw + 2, -hh, w - 4, 15);
          box('#f59e0b', -hw, -hh + 6, w, 9);
          box('#fef08a', -hw + 4, -hh + 2, 4, 11);
          box('#d97706', -hw, -hh + 14, w, 2);
          break;
        case 'Clock':
          // Rounded-pixel casing
          box('#f87171', -hw + 2, -hh, w - 4, h);
          box('#f87171', -hw, -hh + 2, w, h - 4);
          box('#991b1b', -hw + 2, hh - 2, w - 4, 2);
          // Light face
          box('#f5f0e6', -hw + 4, -hh + 4, w - 8, h - 8);
          // Clock hands
          box('#0a0a0a', -1, -hh + 6, 2, 7);
          box('#0a0a0a', -1, -1, 6, 2);
          box('#ff2b24', -1, -1, 2, 2);
          break;
        case 'Vase':
          // Narrow neck & lip
          box('#f0abfc', -hw + 5, -hh, w - 10, 3);
          box('#e879f9', -hw + 6, -hh + 3, w - 12, 9);
          // Wider body
          box('#e879f9', -hw + 2, -hh + 12, w - 4, h - 16);
          box('#c026d3', -hw, -hh + 16, w, h - 22);
          // Base
          box('#86198f', -hw + 4, hh - 4, w - 8, 4);
          // Highlight stripe
          box('rgba(255,255,255,0.55)', -hw + 5, -hh + 13, 3, h - 19);
          break;
        case 'Frame':
          // Dark outer border
          box('#78716c', -hw, -hh, w, h);
          box('#292524', -hw + 2, -hh + 2, w - 4, h - 4);
          // Inner canvas mat
          box('#ece9e1', -hw + 4, -hh + 4, w - 8, h - 8);
          // Minimal pixel landscape inside
          box('#60a5fa', -hw + 5, -hh + 5, w - 10, 9);
          box('#22c55e', -hw + 5, hh - 11, w - 10, 6);
          box('#ff2b24', hw - 10, -hh + 7, 3, 3);
          break;
        case 'Fishbowl':
          // Glass rim & outer bowl
          box('#e0f2fe', -hw + 6, -hh, w - 12, 3);
          box('#bae6fd', -hw + 2, -hh + 3, w - 4, h - 5);
          box('#7dd3fc', -hw, -hh + 7, w, h - 12);
          // Cyan water fill
          box('#0284c7', -hw + 3, -hh + 10, w - 6, h - 13);
          box('#38bdf8', -hw + 3, -hh + 10, w - 6, 4);
          // Tiny orange pixel fish
          box('#f97316', -5, 1, 7, 4);
          box('#fb923c', 2, 0, 3, 6);
          box('#0a0a0a', -4, 2, 1, 1);
          // Glass highlight & flat base
          box('rgba(255,255,255,0.65)', -hw + 5, -hh + 6, 2, 12);
          box('#0369a1', -hw + 7, hh - 2, w - 14, 2);
          break;
        case 'TV':
        case 'Mini Monitor':
        case 'Ultrawide':
          // Dark bezel
          box('#334155', -hw, -hh, w, h - 5);
          box('#1e293b', -hw + 2, -hh + 2, w - 4, h - 9);
          // Screen panel
          box('#0f172a', -hw + 4, -hh + 4, w - 8, h - 13);
          // Subtle screen reflection stripe
          box('rgba(148,163,184,0.22)', -hw + 7, -hh + 6, 10, h - 17);
          box('rgba(236,233,225,0.12)', -hw + 20, -hh + 6, 4, h - 17);
          // Power LED
          box('#ff2b24', hw - 7, hh - 8, 2, 2);
          // Stand feet
          box('#475569', -hw + 12, hh - 5, 6, 5);
          box('#475569', hw - 18, hh - 5, 6, 5);
          box('#64748b', -hw + 9, hh - 2, 12, 2);
          box('#64748b', hw - 21, hh - 2, 12, 2);
          break;
        default:
          // Crisp shaded fallback for Dev Desk & Kitchen props
          box(o.col, -hw, -hh, w, h);
          box('rgba(255,255,255,0.28)', -hw + 2, -hh + 2, Math.max(2, w - 4), 3);
          box('rgba(0,0,0,0.28)', -hw, hh - 3, w, 3);
      }
    }

    function draw() {
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      box('#0a0a0a', 0, 0, 400, 400);
      if (s.shake && !calm) {
        ctx!.translate(Math.random() * 8 - 4, Math.random() * 8 - 4);
      }
      for (let i = 0; i < 400; i += 25) {
        box('#141414', i, 0, 1, 400);
        box('#141414', 0, i, 400, 1);
      }
      for (const [a, b, y] of SHELVES) {
        box('#785a3a', a, y, b - a, 2);
        box('#5c452d', a, y + 2, b - a, 3);
        box('#4a3724', a, y + 5, b - a, 2);
      }
      // Shared shaded CAT perched on top shelf (y = 130)
      const catFrame = s.swiped
        ? PETS.cat.frames.happy[0] ?? PETS.cat.frames.idle[0]
        : PETS.cat.frames.idle[0];
      if (catFrame) {
        const px = 3;
        const startX = 19;
        const startY = 130 - catFrame.length * px;
        catFrame.forEach((row, r) => {
          [...row].forEach((ch, c) => {
            if (ch !== '.') box(getPetColor('cat', ch), startX + c * px, startY + r * px, px, px);
          });
        });
      }
      if (s.swiped) {
        box('#f97316', 54, 109, 10, 6);
        box('#fdba74', 58, 109, 4, 3);
      }

      for (const o of s.items) {
        if (o.dead) continue;
        ctx!.save();
        ctx!.translate(o.x, o.y);
        if (o.air) ctx!.rotate(o.x / 40);
        drawItemSprite(o);
        ctx!.restore();
      }
      for (const p of s.fx) box(p.col, p.x, p.y, 4, 4);
      for (const p of s.pops) text(p.v, p.x, p.y, 11, '#ece9e1');

      if (drag) {
        const v = aim();
        ctx!.fillStyle = '#fef08a';
        for (let i = 1; i < 9; i++) {
          const t = i * 0.04;
          ctx!.fillRect(
            75 + v.x * t,
            120 + v.y * t + (v.y < -20 ? 350 * t * t : 0),
            4,
            4
          );
        }
      }

      // Theme-matched drafting HUD
      text('DAMAGE', 14, 18, 9, 'rgba(236,233,225,0.5)', 'left');
      text('$' + s.bill, 58, 18, 11, '#ece9e1', 'left');
      text(ROOM_NAMES[s.room] ?? 'CLASSIC', 200, 18, 9, 'rgba(236,233,225,0.45)', 'center');
      text('BEST', 330, 18, 9, 'rgba(236,233,225,0.5)', 'right');
      text('$' + Math.max(best, s.bill), 386, 18, 11, '#35f26a', 'right');
      if (s.afterBatReady && !s.done) {
        text('AFTER-BAT READY', 200, 34, 9, '#f97316', 'center');
      }
      if (!s.swiped && !drag) {
        text('DRAG RIGHT TO SWIPE THE MUG', 200, 184, 11, 'rgba(236,233,225,0.75)');
      }
      if (s.done) {
        const comboMult = s.broken >= 6 ? 3 : s.broken >= 3 ? 2 : 1;
        box('rgba(10,10,10,0.88)', 56, 134, 288, 120);
        ctx!.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx!.lineWidth = 1;
        ctx!.strokeRect(56.5, 134.5, 287, 119);
        text('RECEIPT · ' + (ROOM_NAMES[s.room] ?? 'CLASSIC'), 200, 156, 9, 'rgba(236,233,225,0.5)');
        text('You owe $' + s.bill, 200, 188, 24, '#ff2b24');
        if (comboMult > 1) {
          text(`COMBO x${comboMult} (${s.broken} BROKEN)`, 200, 210, 9, '#fbbf24');
        }
        text('TAP FOR NEXT ROOM', 200, 234, 10, 'rgba(236,233,225,0.7)');
      }
      if (pausedRef.current) {
        box('rgba(10,10,10,0.85)', 110, 164, 180, 64);
        ctx!.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx!.lineWidth = 1;
        ctx!.strokeRect(110.5, 164.5, 179, 63);
        text('PAUSED', 200, 201, 14, '#ece9e1');
      }
    }

    const onPointerDown = (e: PointerEvent) => {
      unlockSfx();
      if (!isSfxMuted()) {
        try {
          ac = ac || new AudioContext();
          void ac.resume().catch(() => {});
        } catch {
          // ignore
        }
      }
      if (pausedRef.current) {
        pausedRef.current = false;
        setPaused(false);
        return;
      }
      if (s.done) {
        reset(true);
        return;
      }
      if (s.swiped && !s.afterBatReady) {
        // Tap while settling skips straight to the end card
        s.done = true;
        if (s.bill > best) {
          best = writeBestScore('knock', s.bill);
          onBestRef.current(best);
        }
        return;
      }
      canvas.setPointerCapture(e.pointerId);
      const p = point(e);
      drag = { a: p, b: p };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (drag) drag.b = point(e);
    };

    const onPointerCancel = () => {
      drag = null;
    };

    const onPointerUp = () => {
      if (!drag) return;
      const v = aim();
      drag = null;
      if (Math.hypot(v.x, v.y) < 60) {
        if (s.afterBatReady) {
          // Tiny tap while waiting skips to receipt
          s.done = true;
          if (s.bill > best) {
            best = writeBestScore('knock', s.bill);
            onBestRef.current(best);
          }
        }
        return;
      }
      const target = s.swiped
        ? s.items.find((o) => !o.dead && o.y < 140) || s.items.find((o) => !o.dead)
        : s.items[0];
      if (!target) return;
      target.vx = v.x;
      target.vy = v.y;
      target.air = v.y < -20;
      if (s.swiped) {
        s.afterBatReady = false;
        s.afterBatUsed = true;
      }
      s.swiped = true;
      s.still = 0;
      beep(500, 0.12, 'triangle');
    };

    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
    };

    const autoPause = () => {
      drag = null;
      if (!s.done && s.swiped && !pausedRef.current) {
        pausedRef.current = true;
        setPaused(true);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) autoPause();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'p' || e.key === 'P') {
        if (!e.repeat) togglePause();
      } else if ((e.key === 'r' || e.key === 'R') && !e.repeat) {
        if (s.done || pausedRef.current) {
          pausedRef.current = false;
          setPaused(false);
          reset();
        }
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerCancel);
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('blur', autoPause);
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('visibilitychange', onVisibilityChange);

    function loop(n: number) {
      const t = Math.min(0.02, (n - last) / 1000) || 0.016;
      last = n;
      step(t);
      draw();
      raf = requestAnimationFrame(loop);
    }

    reset();
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerCancel);
      canvas.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('blur', autoPause);
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (ac) {
        void ac.close().catch(() => {});
      }
    };
  }, [togglePause]);

  return (
    <div className={styles.gameShell}>
      <div
        className={styles.canvasWrap}
        style={{
          aspectRatio: '1 / 1',
          width: 'min(100%, 560px, 68vh)',
          margin: '0 auto',
          border: '1px solid rgba(255,255,255,0.08)',
          overscrollBehavior: 'contain',
          touchAction: 'none',
        }}
      >
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          style={{ touchAction: 'none', overscrollBehavior: 'contain' }}
          aria-label="Knock It Off game"
        />
      </div>
      <div className={styles.legend}>
        <span>Drag the way the paw should swipe, then let go. One swipe per room.</span>
        <button
          type="button"
          className={styles.pauseBtn}
          onClick={togglePause}
          aria-pressed={paused}
        >
          {paused ? 'RESUME' : 'PAUSE'}
        </button>
      </div>
    </div>
  );
}
