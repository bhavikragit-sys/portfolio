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

interface Pt {
  x: number;
  y: number;
}

interface Line {
  a: Pt;
  b: Pt;
}

interface Obs {
  type: 'gap' | 'spike' | 'bird' | 'acorn' | 'spring';
  x: number;
  w: number;
  y: number;
  n: number;
  dead?: number;
  used?: number;
  slowDone?: number;
}

interface Carrot {
  x: number;
  y: number;
  got?: number;
  miss?: number;
}

interface Fx {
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

interface State {
  d: number;
  t: number;
  y: number;
  vy: number;
  ink: number;
  lines: Line[];
  obs: Obs[];
  car: Carrot[];
  fx: Fx[];
  pops: Pop[];
  next: number;
  n: number;
  score: number;
  combo: number;
  squash: number;
  shake: number;
  ground: boolean;
  on: boolean;
  over: boolean;
  wait: number;
}

export function BunDrawGame({ onBestChange }: Props) {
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

    const calm = prefersReducedMotion();
    let best = readBestScore('bun_draw');
    let last = 0;
    let raf = 0;
    let pen: Pt | null = null;
    let drewSeg = false;
    let ac: AudioContext | null = null;
    let s: State;

    function beep(
      f: number,
      to: number,
      len: number,
      type: OscillatorType = 'square',
      vol = 0.05
    ) {
      if (isSfxMuted() || !ac) return;
      try {
        const o = ac.createOscillator();
        const g = ac.createGain();
        const t = ac.currentTime;
        o.type = type;
        o.frequency.setValueAtTime(f, t);
        o.frequency.exponentialRampToValueAtTime(to, t + len);
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + len);
        o.connect(g).connect(ac.destination);
        o.start(t);
        o.stop(t + len);
      } catch {
        // ignore audio errors
      }
    }

    function reset() {
      pen = null;
      s = {
        d: 0,
        t: 0,
        y: 300,
        vy: 0,
        ink: 300,
        lines: [],
        obs: [],
        car: [],
        fx: [],
        pops: [],
        next: 480,
        n: 0,
        score: 0,
        combo: 0,
        squash: 0,
        shake: 0,
        ground: true,
        on: false,
        over: false,
        wait: 0,
      };
    }

    function burst(a: number, y: number, col: string, n: number) {
      for (let i = 0; i < n; i++) {
        s.fx.push({
          x: a,
          y,
          vx: Math.random() * 160 - 80,
          vy: -Math.random() * 140,
          life: 0.3 + Math.random() * 0.3,
          col,
        });
      }
    }

    function point(e: PointerEvent): Pt {
      const r = canvas!.getBoundingClientRect();
      let y = ((e.clientY - r.top) / r.height) * 400;
      if (Math.abs(y - 300) < 12) y = 300;
      return { x: ((e.clientX - r.left) / r.width) * 400 + s.d, y };
    }

    const score = () => ((s.d / 10) | 0) + s.score;

    function end() {
      s.over = true;
      s.wait = 0.5;
      s.shake = 0.35;
      pen = null;
      burst(s.d + 100, Math.min(s.y, 390) - 12, '#f5f0e6', 30);
      beep(220, 40, 0.4, 'sawtooth', 0.08);
      const cur = score();
      if (cur > best) {
        best = writeBestScore('bun_draw', cur);
        onBestRef.current(best);
      }
    }

    function at(l: Line, w: number): number | null {
      const { a, b } = l;
      if (a.x === b.x || w < Math.min(a.x, b.x) || w > Math.max(a.x, b.x)) {
        return null;
      }
      return a.y + ((b.y - a.y) * (w - a.x)) / (b.x - a.x);
    }

    function spawn() {
      const n = s.n++;
      const types: ReadonlyArray<'gap' | 'spike' | 'bird' | 'acorn' | 'spring'> = [
        'gap',
        'spike',
        'bird',
        'acorn',
        'spring',
      ];
      const type: 'gap' | 'spike' | 'bird' | 'acorn' | 'spring' =
        (n < 3 ? types[n] : types[(Math.random() * types.length) | 0]) ?? 'gap';
      const w = type === 'gap' ? (n ? 70 + Math.random() * 70 : 70) : type === 'spring' ? 28 : 26;
      const y = type === 'bird' ? 150 : type === 'acorn' ? 290 : 300;
      s.obs.push({ type, x: s.next, w, y, n });
      for (let i = 0; i < 3; i++) {
        s.car.push({
          x: s.next + w / 2 - 30 + i * 30 + (type === 'spring' ? 68 : 0),
          y:
            type === 'spike'
              ? 235 - (i === 1 ? 18 : 0)
              : type === 'gap'
              ? 270
              : type === 'acorn'
              ? 248 - (i === 1 ? 14 : 0)
              : type === 'spring'
              ? 176 - (i === 1 ? 18 : 0)
              : 200 + i * 12,
        });
      }
      s.next += w + (type === 'spring' ? 280 : 220) + Math.random() * 100;
    }

    function step(t: number) {
      if (pausedRef.current) return;
      s.shake = Math.max(0, s.shake - t);
      s.squash *= Math.pow(0.002, t);
      for (const p of s.fx) {
        p.x += p.vx * t;
        p.y += p.vy * t;
        p.vy += 400 * t;
        p.life -= t;
      }
      for (const p of s.pops) {
        p.y -= 30 * t;
        p.life -= t;
      }
      s.fx = s.fx.filter((p) => p.life > 0);
      s.pops = s.pops.filter((p) => p.life > 0);
      if (s.over) {
        s.wait -= t;
        return;
      }
      if (!s.on) return;

      const first = s.obs.find(
        (o) => o.n < 3 && !o.slowDone && o.x + o.w > s.d + 100
      );
      const slow =
        first && first.x - s.d < 260 && first.x - s.d > 110 ? 0.45 : 1;
      const k = t * slow;
      s.t += k;
      s.d += Math.min(220, 100 + s.d / 70) * k;
      s.ink = Math.min(300, s.ink + 100 * t);
      while (s.d + 600 > s.next) spawn();

      const w = s.d + 100;
      const old = s.y;
      s.vy += 900 * k;
      let ny = old + s.vy * k;
      const floors = s.lines
        .map((l) => at(l, w))
        .filter((v): v is number => v !== null);
      if (!s.obs.some((o) => o.type === 'gap' && w > o.x && w < o.x + o.w)) {
        floors.push(300);
      }
      const hit = floors.filter((f) => old <= f + 14 && ny >= f);
      const was = s.ground;
      s.ground = hit.length > 0;
      if (s.ground) {
        const impact = s.vy;
        ny = Math.min(...hit);
        s.vy = Math.max(-340, Math.min(0, (ny - old) / k));
        // Subtle downhill slide boost with blush dust particles
        if (ny > old + 0.6) {
          s.d += 45 * k;
          if (Math.random() < k * 14) burst(w - 8, ny, '#fecdd3', 1);
        }
        if (!was && impact > 150) {
          s.squash = 0.35;
          burst(w, ny, '#a8a29e', 8);
          beep(160, 80, 0.08, 'triangle');
        }
        if (Math.random() < k * 8) burst(w - 10, ny, '#57534e', 1);
      }
      s.y = ny;

      for (const a of s.car) {
        if (!a.got && Math.hypot(a.x - w, a.y - (s.y - 16)) < 22) {
          a.got = 1;
          s.combo++;
          const v = 5 * Math.min(s.combo, 6);
          s.score += v;
          s.ink = Math.min(300, s.ink + 25);
          s.pops.push({ x: a.x, y: a.y, v: '+' + v, life: 0.7 });
          burst(a.x, a.y, '#fb923c', 7);
          beep(500 + Math.min(s.combo, 10) * 80, 1200 + s.combo * 60, 0.1);
        } else if (!a.got && !a.miss && a.x < w - 30) {
          a.miss = 1;
          s.combo = 0;
        }
      }

      for (const o of s.obs) {
        if (o.type === 'spike' && Math.abs(o.x + 13 - w) < 18 && s.y > 282) {
          end();
        }
        if (o.type === 'bird' && !o.dead && o.x - s.d < 400) {
          o.x -= 50 * k;
          const dx = w - o.x;
          const dy = s.y - 12 - o.y;
          const h = Math.hypot(dx, dy) || 1;
          o.x += (dx / h) * 30 * k;
          o.y += (dy / h) * 90 * k;
          if (
            s.lines.some((l) => {
              const v = at(l, o.x);
              return v !== null && Math.abs(v - o.y) < 14;
            })
          ) {
            o.dead = 1;
            s.score += 25;
            s.pops.push({ x: o.x, y: o.y, v: 'Blocked +25', life: 0.8 });
            burst(o.x, o.y, '#22d3ee', 16);
            s.shake = 0.15;
            beep(900, 200, 0.15);
          } else if (h < 18 && !s.over) {
            end();
          }
        }
        if (o.type === 'acorn' && !o.dead && o.x - s.d < 420) {
          o.x -= 68 * k;
          if (
            s.lines.some((l) => {
              const v = at(l, o.x);
              return v !== null && Math.abs(v - o.y) < 16;
            })
          ) {
            o.dead = 1;
            s.score += 20;
            s.pops.push({ x: o.x, y: o.y - 8, v: 'Deflected +20', life: 0.8 });
            burst(o.x, o.y, '#fbbf24', 12);
            s.shake = 0.1;
            beep(660, 240, 0.12, 'triangle');
          } else if (Math.abs(o.x - w) < 15 && s.y > 282 && !s.over) {
            end();
          }
        }
        if (
          o.type === 'spring' &&
          !o.used &&
          Math.abs(o.x + 14 - w) < 18 &&
          s.y >= 282 &&
          s.y <= 308
        ) {
          o.used = 1;
          s.vy = -420;
          s.ground = false;
          s.squash = 0.35;
          burst(o.x + 14, 296, '#fda4af', 10);
          s.pops.push({ x: o.x + 14, y: 274, v: 'BOING', life: 0.6 });
          beep(280, 760, 0.16, 'triangle');
        }
      }

      if (s.y > 420 && !s.over) end();
      s.obs = s.obs.filter((o) => !o.dead && o.x + o.w > s.d - 20);
      s.car = s.car.filter((a) => !a.got && a.x > s.d - 20);
      s.lines = s.lines.filter((l) => Math.max(l.a.x, l.b.x) > s.d - 20);
    }

    function box(col: string, a: number, b: number, w: number, h: number) {
      ctx!.fillStyle = col;
      ctx!.fillRect(a | 0, b | 0, w, h);
    }

    function text(
      v: string | number,
      y: number,
      n: number,
      a = 200,
      al: CanvasTextAlign = 'center',
      col = '#f5f0e6'
    ) {
      ctx!.fillStyle = col;
      ctx!.font = '600 ' + n + 'px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx!.textAlign = al;
      ctx!.fillText(String(v), a, y);
    }

    function hero() {
      const sq = calm ? 0 : s.squash;
      const y = s.y;
      const walkFrames = PETS.bun.frames.walk;
      const idx = s.ground ? (((s.t * 10) | 0) % walkFrames.length) : 0;
      const bunFrame = walkFrames[idx] ?? PETS.bun.frames.idle[0];
      ctx!.save();
      ctx!.translate(100, y);
      ctx!.scale(1 + sq, 1 - sq);
      if (bunFrame) {
        const px = 3;
        const ox = -Math.floor((PETS.bun.width * px) / 2);
        const oy = -bunFrame.length * px;
        bunFrame.forEach((r, j) =>
          [...r].forEach((ch, i) => {
            if (ch !== '.') box(getPetColor('bun', ch), ox + i * px, oy + j * px, px, px);
          })
        );
      }
      ctx!.restore();
    }

    function line(
      col: string,
      w: number,
      pts: ReadonlyArray<readonly [number, number, number, number]>
    ) {
      ctx!.strokeStyle = col;
      ctx!.lineWidth = w;
      ctx!.lineCap = 'round';
      ctx!.beginPath();
      for (const [a, b, c2, d] of pts) {
        ctx!.moveTo(a, b);
        ctx!.lineTo(c2, d);
      }
      ctx!.stroke();
    }

    function draw() {
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      box('#0a0a0a', 0, 0, 400, 400);
      if (s.shake && !calm) {
        ctx!.translate(Math.random() * 8 - 4, Math.random() * 8 - 4);
      }
      for (let i = -((s.d * 0.5) % 25); i < 400; i += 25) {
        box('#141414', i, 0, 1, 400);
      }
      for (let i = 0; i < 400; i += 25) box('#141414', 0, i, 400, 1);
      for (let i = 0; i < 30; i++) {
        box(
          '#57534e',
          (i * 137 - ((s.d * 0.1) % 400) + 800) % 400,
          40 + ((i * 53) % 170),
          2,
          2
        );
      }
      box('#f5f0e6', 320, 60, 30, 30);
      box('#0a0a0a', 312, 54, 28, 28);
      for (const [sp, col, h] of [
        [0.2, '#141418', 90],
        [0.45, '#1c1b22', 55],
      ] as const) {
        for (let i = -1; i < 8; i++) {
          const a = i * 70 - ((s.d * sp) % 70);
          const k = Math.floor((s.d * sp) / 70) + i;
          box(col, a, 300 - h - (((k * 37) % 40) + 40) % 40, 71, h + 40);
        }
      }
      box('#1c1917', 0, 300, 400, 100);
      box('#a8a29e', 0, 300, 400, 4);
      for (let i = -(s.d % 40); i < 400; i += 40) {
        box('#44403c', i, 314, 14, 4);
      }
      for (const o of s.obs) {
        const a = o.x - s.d;
        if (o.type === 'gap') {
          box('#000', a, 300, o.w, 100);
          box('#a8a29e', a - 3, 300, 3, 14);
          box('#a8a29e', a + o.w, 300, 3, 14);
        }
        if (o.type === 'spike') {
          for (let i = 0; i < 2; i++) {
            ctx!.fillStyle = '#ef4444';
            ctx!.beginPath();
            ctx!.moveTo(a + i * 13, 300);
            ctx!.lineTo(a + i * 13 + 6.5, 278);
            ctx!.lineTo(a + i * 13 + 13, 300);
            ctx!.fill();
          }
        }
        if (o.type === 'bird') {
          const f = (((s.t * 10) | 0) % 2) * 8;
          box('#22d3ee', a - 9, o.y - 6, 18, 12);
          box('#22d3ee', a - 21, o.y - 10 + f, 12, 5);
          box('#22d3ee', a + 9, o.y - 10 + f, 12, 5);
          box('#0a0a0a', a - 6, o.y - 2, 4, 4);
        }
        if (o.type === 'acorn') {
          box('#78350f', a - 9, o.y - 10, 18, 8);
          box('#92400e', a - 7, o.y - 12, 14, 4);
          box('#d97706', a - 8, o.y - 2, 16, 10);
          box('#fbbf24', a - 6, o.y, 4, 4);
          box('#451a03', a - 1, o.y - 14, 2, 3);
        }
        if (o.type === 'spring') {
          const comp = o.used ? 4 : 0;
          box('#fda4af', a + 2, 286 + comp, 24, 6);
          box('#fb7185', a + 4, 284 + comp, 20, 3);
          box('#f5f0e6', a + 8, 286 + comp, 3, 2);
          box('#f5f0e6', a + 17, 286 + comp, 3, 2);
          box('#a8a29e', a + 8, 292 + comp, 12, 8 - comp);
        }
        if (o.n < 3 && a > 60 && a < 400) {
          const g: readonly [number, number, number, number] =
            o.type === 'gap'
              ? [a - 15, 300, a + o.w + 15, 300]
              : o.type === 'spike'
              ? [a - 70, 300, a + 10, 250]
              : [a - 60, 120, a + 10, 190];
          ctx!.setLineDash([6, 6]);
          line('#777', 3, [g]);
          ctx!.setLineDash([]);
          const p = (performance.now() / 900) % 1;
          box(
            '#fff',
            g[0] + (g[2] - g[0]) * p - 4,
            g[1] + (g[3] - g[1]) * p - 4,
            8,
            8
          );
          text(
            o.type === 'gap'
              ? 'DRAW A BRIDGE'
              : o.type === 'spike'
              ? 'DRAW A RAMP'
              : 'BLOCK THE BIRD',
            80,
            11,
            200,
            'center',
            'rgba(236,233,225,0.8)'
          );
        }
      }
      for (const a of s.car) {
        const q = a.x - s.d;
        const b = a.y + Math.sin(performance.now() / 200 + a.x) * 2;
        box('#22c55e', q - 2, b - 10, 4, 6);
        box('#fb923c', q - 5, b - 4, 10, 6);
        box('#fb923c', q - 3, b + 2, 6, 5);
        box('#fb923c', q - 1, b + 7, 2, 3);
      }
      const l = s.lines.map(
        (ln) =>
          [ln.a.x - s.d, ln.a.y, ln.b.x - s.d, ln.b.y] as const
      );
      line('rgba(253,164,175,.3)', 12, l);
      line('#fecdd3', 4, l);
      if (!(s.over && s.y < 420)) hero();
      for (const p of s.fx) box(p.col, p.x - s.d, p.y, 3, 3);
      for (const p of s.pops) text(p.v, p.y, 14, p.x - s.d);

      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Theme-matched drafting HUD
      text('SCORE', 18, 9, 14, 'left', 'rgba(236,233,225,0.5)');
      text(score(), 18, 12, 56, 'left', '#ece9e1');
      text('BEST', 18, 9, 344, 'right', 'rgba(236,233,225,0.5)');
      text(Math.max(best, score()), 18, 11, 386, 'right', '#35f26a');
      if (s.combo > 1) text('STREAK x' + s.combo, 38, 9, 14, 'left', '#fb923c');
      text('INK', 383, 9, 14, 'left', 'rgba(236,233,225,0.5)');
      box('#0a0a0a', 40, 375, 150, 9);
      box(s.ink < 60 ? '#ff2b24' : '#fecdd3', 40, 375, s.ink / 2, 9);
      ctx!.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx!.lineWidth = 1;
      ctx!.strokeRect(39.5, 374.5, 151, 10);

      if (!s.on) {
        box('rgba(10,10,10,0.85)', 24, 96, 352, 108);
        ctx!.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx!.lineWidth = 1;
        ctx!.strokeRect(24.5, 96.5, 351, 107);
        text('DRAW THE WAY', 140, 22, 200, 'center', '#ece9e1');
        text('TOUCH TO START, THEN DRAW FOR BUN', 174, 10, 200, 'center', 'rgba(236,233,225,0.65)');
      }
      if (s.over) {
        box('rgba(10,10,10,0.88)', 24, 92, 352, 132);
        ctx!.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx!.lineWidth = 1;
        ctx!.strokeRect(24.5, 92.5, 351, 131);
        text('GAME OVER', 124, 14, 200, 'center', '#ff2b24');
        text(score(), 168, 32, 200, 'center', '#ece9e1');
        text('TAP TO RUN AGAIN', 202, 10, 200, 'center', 'rgba(236,233,225,0.7)');
      }
      if (pausedRef.current) {
        box('rgba(10,10,10,0.85)', 110, 164, 180, 64);
        ctx!.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx!.lineWidth = 1;
        ctx!.strokeRect(110.5, 164.5, 179, 63);
        text('PAUSED', 201, 14, 200, 'center', '#ece9e1');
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
      if (s.over) {
        if (s.wait <= 0) reset();
        return;
      }
      s.on = true;
      drewSeg = false;
      canvas.setPointerCapture(e.pointerId);
      pen = point(e);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!pen || s.over) return;
      const p = point(e);
      const l = Math.hypot(p.x - pen.x, p.y - pen.y);
      if (l < 6) return;
      if (l <= s.ink) {
        s.lines.push({ a: pen, b: p });
        drewSeg = true;
        s.ink -= l;
        burst(p.x, p.y, '#fecdd3', 1);
        if (s.lines.length % 4 === 0) beep(500 + s.ink, 700, 0.04, 'sine', 0.02);
      }
      pen = p;
    };

    const onPointerUp = () => {
      if (drewSeg) {
        for (const o of s.obs) {
          if (o.n < 3 && !o.slowDone && o.x - s.d < 300 && o.x + o.w > s.d + 80) {
            o.slowDone = 1;
          }
        }
      }
      drewSeg = false;
      pen = null;
    };

    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
    };

    const onBlur = () => {
      pen = null;
      if (s) {
        s.on = false;
        if (!s.over && !pausedRef.current) {
          pausedRef.current = true;
          setPaused(true);
        }
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) onBlur();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'p' || e.key === 'P') {
        if (!e.repeat) togglePause();
      } else if ((e.key === 'r' || e.key === 'R') && !e.repeat) {
        if (s.over || pausedRef.current) {
          pausedRef.current = false;
          setPaused(false);
          reset();
        }
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('blur', onBlur);
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('visibilitychange', onVisibilityChange);

    function loop(n: number) {
      const t = Math.min(0.033, (n - last) / 1000) || 0.016;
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
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('blur', onBlur);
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
          aria-label="BUN: Draw the Way game"
        />
      </div>
      <div className={styles.legend}>
        <span>Touch to start, then draw bridges, ramps &amp; shields for BUN.</span>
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
