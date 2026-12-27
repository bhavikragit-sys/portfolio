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

interface Foe {
  x: number;
  y: number;
  ox?: number;
  oy?: number;
  p: number;
  hp: number;
  big?: boolean;
  boss?: boolean;
  bomb?: boolean;
  locks: number;
  touch?: boolean;
  dead?: number;
}

interface Missile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  f: Foe;
  t: number;
  size: number;
  trail: [number, number][];
  done?: number;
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

interface WaveRing {
  x: number;
  y: number;
  r: number;
  life: number;
}

interface State {
  foes: Foe[];
  mis: Missile[];
  fx: Fx[];
  pops: Pop[];
  waves: WaveRing[];
  wave: number;
  loop: number;
  score: number;
  lives: number;
  shake: number;
  flash: number;
  flashW?: number;
  hold?: number;
  banner?: number;
  bn?: number;
  aim?: number;
  bt?: number;
  bossBt?: number;
  by?: number;
  taught?: boolean;
  won?: boolean;
  on: boolean;
  over: boolean;
  wait: number;
}

export function BotMissileGame({ onBestChange }: Props) {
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

    let best = readBestScore('missile');
    let last = 0;
    let raf = 0;
    let finger: { x: number; y: number } | null = null;
    let ac: AudioContext | null = null;
    let s: State;
    const calm = prefersReducedMotion();

    function beep(f: number, to: number, len: number, type?: OscillatorType) {
      if (isSfxMuted() || !ac) return;
      try {
        const o = ac.createOscillator();
        const g = ac.createGain();
        const t = ac.currentTime;
        o.type = type || 'square';
        o.frequency.setValueAtTime(f, t);
        o.frequency.exponentialRampToValueAtTime(to, t + len);
        g.gain.setValueAtTime(0.05, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + len);
        o.connect(g).connect(ac.destination);
        o.start(t);
        o.stop(t + len);
      } catch {
        // ignore audio errors
      }
    }

    function wave() {
      s.wave++;
      if (s.wave === 5) {
        for (let i = 0; i < 8; i++) {
          const g = i * 0.785;
          s.foes.push({
            ox: Math.cos(g) * 80,
            oy: Math.sin(g) * 50,
            x: 200 + Math.cos(g) * 80,
            y: -80 + Math.sin(g) * 50,
            p: 0,
            hp: 2,
            big: true,
            boss: true,
            locks: 0,
          });
        }
        s.pops.push({ x: 200, y: 220, v: 'Boss incoming', life: 1.5 });
        return;
      }
      const n = Math.min(8 + s.wave * 3, 36);
      for (let i = 0; i < n; i++) {
        const big = s.wave > 2 && i % 9 === 0;
        s.foes.push({
          x: 40 + (i % 8) * 46,
          y: -20 - ((i / 8) | 0) * 42,
          p: i,
          hp: big ? 3 : 1,
          big,
          locks: 0,
        });
      }
    }

    function reset() {
      finger = null;
      s = {
        foes: [],
        mis: [],
        fx: [],
        pops: [],
        waves: [],
        wave: 0,
        loop: 1,
        score: 0,
        lives: 3,
        shake: 0,
        flash: 0,
        on: false,
        over: false,
        wait: 0,
      };
      wave();
    }

    function nextLoop() {
      finger = null;
      s.foes = [];
      s.mis = [];
      s.waves = [];
      s.wave = 0;
      s.loop++;
      s.by = undefined;
      s.bossBt = undefined;
      s.over = false;
      s.won = false;
      s.on = true;
      s.pops.push({ x: 200, y: 200, v: 'LOOP ' + s.loop, life: 1.2 });
      wave();
    }

    function point(e: PointerEvent) {
      const r = canvas!.getBoundingClientRect();
      return {
        x: ((e.clientX - r.left) / r.width) * 400,
        y: ((e.clientY - r.top) / r.height) * 400,
      };
    }

    const total = () => s.foes.reduce((n, f) => n + f.locks, 0);

    function mark(p: { x: number; y: number }) {
      const from = finger || p;
      const n = Math.ceil(Math.hypot(p.x - from.x, p.y - from.y) / 8) || 1;
      for (let i = 1; i <= n; i++) {
        const a = from.x + ((p.x - from.x) * i) / n;
        const b = from.y + ((p.y - from.y) * i) / n;
        for (const f of s.foes) {
          const near = Math.hypot(f.x - a, f.y - b) < (f.big ? 30 : 22);
          if (near && !f.touch && f.locks < f.hp && total() < 20) {
            f.locks = f.hp;
            const t = total();
            beep(400 + t * 60, 500 + t * 60, 0.06);
          }
          f.touch = near;
        }
      }
      finger = p;
    }

    function fire() {
      if (!finger) return;
      finger = null;
      let i = 0;
      const size = total();
      for (const f of s.foes) {
        for (let k = 0; k < f.locks; k++, i++) {
          const a = -1.57 + (i % 2 ? 1 : -1) * (0.5 + i * 0.07);
          s.mis.push({
            x: 200,
            y: 362,
            vx: Math.cos(a) * 300,
            vy: Math.sin(a) * 300,
            f,
            t: -i * 0.025,
            size,
            trail: [],
          });
        }
        f.locks = 0;
        f.touch = false;
      }
      if (i) beep(150, 900, 0.35, 'sawtooth');
    }

    function releaseLock() {
      const n = total();
      if (finger && n) {
        s.taught = true;
        if (n >= 10) {
          s.hold = 0.18;
          s.flashW = 0.25;
          s.banner = 1;
          s.bn = n;
          s.shake = 0.3;
          beep(80, 600, 0.5, 'sawtooth');
        }
      }
      fire();
    }

    function boom(a: number, b: number, col: string, n: number) {
      for (let i = 0; i < n; i++) {
        const g = Math.random() * 6.28;
        const v = 40 + Math.random() * 180;
        s.fx.push({
          x: a,
          y: b,
          vx: Math.cos(g) * v,
          vy: Math.sin(g) * v,
          life: 0.3 + Math.random() * 0.4,
          col,
        });
      }
    }

    function step(t: number) {
      if (pausedRef.current) return;
      if (s.hold && s.hold > 0) {
        s.hold -= t;
        return;
      }
      s.flashW = Math.max(0, (s.flashW || 0) - t);
      s.banner = Math.max(0, (s.banner || 0) - t);
      s.wait -= t;
      s.shake = Math.max(0, s.shake - t);
      s.flash = Math.max(0, s.flash - t);
      for (const p of s.fx) {
        p.x += p.vx * t;
        p.y += p.vy * t;
        p.life -= t;
      }
      for (const p of s.pops) {
        p.y -= 25 * t;
        p.life -= t;
      }
      for (const wv of s.waves) {
        wv.r += 220 * t;
        wv.life -= t;
      }
      s.fx = s.fx.filter((p) => p.life > 0);
      s.pops = s.pops.filter((p) => p.life > 0);
      s.waves = s.waves.filter((wv) => wv.life > 0);
      if (!s.on || s.over) return;

      const loopScale = 1 + (s.loop - 1) * 0.18;
      s.aim = finger ? (s.aim || 0) + t : 0;
      if (s.aim > 1.6) {
        releaseLock();
        s.aim = 0;
      }
      const k = finger ? t * 0.5 : t;
      if (s.wave > 1) {
        s.bt = (s.bt === undefined ? 2 : s.bt) - k;
        const from = s.foes.filter((f) => !f.bomb && f.y > 20);
        if (s.bt < 0 && from.length) {
          s.bt = Math.max(0.55, 2.4 - s.wave * 0.35);
          const g = from[(Math.random() * from.length) | 0];
          if (g) s.foes.push({ x: g.x, y: g.y, p: 0, hp: 1, bomb: true, locks: 0 });
        }
      }
      const bossNodesLeft = s.foes.filter((f) => f.boss && !f.dead).length;
      const bossPhase2 = s.wave === 5 && bossNodesLeft > 0 && bossNodesLeft <= 4;
      if (bossPhase2) {
        s.bossBt = (s.bossBt === undefined ? 1.8 : s.bossBt) - k;
        const core = s.foes.find((f) => f.boss && !f.dead);
        if (s.bossBt < 0 && core) {
          s.bossBt = 1.65;
          const bx = core.x - (core.ox || 0);
          const by = core.y - (core.oy || 0);
          s.foes.push({ x: bx, y: by + 20, p: 0, hp: 1, bomb: true, locks: 0 });
        }
      }
      for (const f of s.foes) {
        if (f.bomb) {
          f.y += (65 + s.wave * 14) * k * loopScale;
          f.x += (200 - f.x) * 0.5 * k;
          if (f.y > 340) {
            f.dead = 1;
            s.lives--;
            s.shake = 0.4;
            s.flash = 0.2;
            boom(f.x, f.y, '#f97316', 30);
            beep(200, 40, 0.4, 'sawtooth');
          }
          continue;
        }
        if (f.boss) {
          f.p += k * (bossPhase2 ? 1.55 : 1);
          if (s.by === undefined) s.by = -60;
          s.by += (s.by < 130 ? 70 : 4) * k;
          f.x = 200 + Math.sin(f.p * 0.8) * 60 + (f.ox || 0);
          f.y = s.by + (f.oy || 0);
          if (f.y > 340) s.lives = 0;
          continue;
        }
        f.p += k;
        f.y += (f.y < 30 ? 120 : (18 + s.wave * 6) * loopScale) * k;
        f.x += Math.sin(f.p * 2) * 22 * k;
        if (f.y > 340) {
          f.dead = 1;
          s.lives--;
          s.shake = 0.4;
          s.flash = 0.2;
          boom(f.x, f.y, '#ef4444', 30);
          beep(200, 40, 0.4, 'sawtooth');
        }
      }
      for (const m of s.mis) {
        m.t += t;
        if (m.t < 0) continue;
        if (m.f.dead) m.f = s.foes.find((f) => !f.dead && f.y > 0) || m.f;
        const dx = m.f.x - m.x;
        const dy = m.f.y - m.y;
        const d = Math.hypot(dx, dy) || 1;
        const turn = Math.min(1, t * (3 + m.t * 20));
        const v = 300 + m.t * 500;
        m.vx += ((dx / d) * v - m.vx) * turn;
        m.vy += ((dy / d) * v - m.vy) * turn;
        m.x += m.vx * t;
        m.y += m.vy * t;
        m.trail.push([m.x, m.y]);
        if (m.trail.length > 9) m.trail.shift();
        if (d < 16 || m.t > 2) {
          m.done = 1;
          if (!m.f.dead) {
            boom(m.x, m.y, '#fbbf24', 6);
            if (--m.f.hp <= 0) {
              m.f.dead = 1;
              const gain = 10 * m.size * (m.f.big ? 3 : 1);
              s.score += gain;
              s.pops.push({ x: m.f.x, y: m.f.y, v: '+' + gain, life: 0.6 });
              if (m.f.bomb) {
                // Mid-air bomb chain-reaction shockwave (~55px)
                s.waves.push({ x: m.f.x, y: m.f.y, r: 8, life: 0.28 });
                boom(m.f.x, m.f.y, '#f97316', 18);
                boom(m.f.x, m.f.y, '#22d3ee', 12);
                s.shake = 0.22;
                for (const other of s.foes) {
                  if (other.dead || other === m.f) continue;
                  if (Math.hypot(other.x - m.f.x, other.y - m.f.y) <= 55) {
                    other.hp -= 1;
                    if (other.hp <= 0) {
                      other.dead = 1;
                      const g2 = 20 * (other.big ? 3 : 1);
                      s.score += g2;
                      s.pops.push({ x: other.x, y: other.y, v: '+' + g2, life: 0.6 });
                      boom(other.x, other.y, '#fb7185', 14);
                    }
                  }
                }
              } else {
                boom(m.f.x, m.f.y, '#fb7185', m.f.big ? 50 : 18);
                s.shake = m.f.big ? 0.3 : 0.12;
              }
              beep(300 + Math.random() * 200, 50, 0.18);
            }
          }
        }
      }
      s.mis = s.mis.filter((m) => !m.done);
      s.foes = s.foes.filter((f) => !f.dead);
      if (s.lives <= 0) {
        s.over = true;
        s.wait = 0.7;
        finger = null;
        if (s.score > best) {
          best = writeBestScore('missile', s.score);
          onBestRef.current(best);
        }
      } else if (!s.foes.length && !s.mis.length && s.wave === 5) {
        s.over = true;
        s.won = true;
        s.wait = 0.7;
        finger = null;
        if (s.score > best) {
          best = writeBestScore('missile', s.score);
          onBestRef.current(best);
        }
      } else if (!s.foes.length && !s.mis.length) {
        s.pops.push({ x: 200, y: 200, v: 'Wave cleared', life: 1 });
        wave();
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

    function drawBrackets(bx: number, by: number, bw: number, bh: number) {
      const cLen = 6;
      ctx!.fillStyle = 'rgba(34,211,238,0.08)';
      ctx!.fillRect(bx, by, bw, bh);
      ctx!.strokeStyle = '#22d3ee';
      ctx!.lineWidth = 2;
      ctx!.beginPath();
      // Top-left
      ctx!.moveTo(bx, by + cLen);
      ctx!.lineTo(bx, by);
      ctx!.lineTo(bx + cLen, by);
      // Top-right
      ctx!.moveTo(bx + bw - cLen, by);
      ctx!.lineTo(bx + bw, by);
      ctx!.lineTo(bx + bw, by + cLen);
      // Bottom-left
      ctx!.moveTo(bx, by + bh - cLen);
      ctx!.lineTo(bx, by + bh);
      ctx!.lineTo(bx + cLen, by + bh);
      // Bottom-right
      ctx!.moveTo(bx + bw - cLen, by + bh);
      ctx!.lineTo(bx + bw, by + bh);
      ctx!.lineTo(bx + bw, by + bh - cLen);
      ctx!.stroke();
    }

    function draw() {
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      box('#0a0a0a', 0, 0, 400, 400);
      if (s.shake && !calm) {
        ctx!.translate(Math.random() * 10 - 5, Math.random() * 10 - 5);
      }
      for (let i = 0; i < 400; i += 25) {
        box('#141414', i, 0, 1, 400);
        box('#141414', 0, i, 400, 1);
      }
      // Sleek 1px dashed red defense line at y = 340
      ctx!.strokeStyle = 'rgba(255,43,36,0.55)';
      ctx!.lineWidth = 1;
      ctx!.setLineDash([6, 4]);
      ctx!.beginPath();
      ctx!.moveTo(0, 340.5);
      ctx!.lineTo(400, 340.5);
      ctx!.stroke();
      ctx!.setLineDash([]);

      const core = s.foes.find((f) => f.boss);
      if (core) {
        const a = core.x - (core.ox || 0);
        const b = core.y - (core.oy || 0);
        ctx!.strokeStyle = '#7c3aed';
        ctx!.lineWidth = 6;
        for (const f of s.foes.filter((q) => q.boss)) {
          ctx!.beginPath();
          ctx!.moveTo(a, b);
          ctx!.lineTo(f.x, f.y);
          ctx!.stroke();
        }
        box('#4c1d95', a - 34, b - 26, 68, 52);
        box('#6d28d9', a - 34, b - 26, 68, 4);
        box('#3b0764', a - 34, b + 22, 68, 4);
        box('#ef4444', a - 20, b - 8, 12, 10);
        box('#fca5a5', a - 18, b - 6, 4, 3);
        box('#ef4444', a + 8, b - 8, 12, 10);
        box('#fca5a5', a + 10, b - 6, 4, 3);
      }
      for (const f of s.foes) {
        if (f.bomb) {
          box('#ea580c', f.x - 7, f.y - 7, 14, 14);
          box('#f97316', f.x - 6, f.y - 6, 12, 10);
          box('rgba(255,255,255,0.45)', f.x - 5, f.y - 5, 4, 3);
          box('#fef08a', f.x - 2, f.y - 13, 4, 6);
          box('#ff2b24', f.x - 1, f.y - 14, 2, 2);
          if (f.locks) {
            drawBrackets(f.x - 12, f.y - 12, 24, 24);
          }
          continue;
        }
        const r = f.big ? 18 : 11;
        box(f.big ? '#a855f7' : '#f43f5e', f.x - r, f.y - r * 0.7, r * 2, r * 1.4);
        box(f.big ? '#c084fc' : '#fb7185', f.x - r + 2, f.y - r * 0.7, r * 2 - 4, r * 0.9);
        box('rgba(255,255,255,0.28)', f.x - r + 3, f.y - r * 0.7 + 1, r - 2, 2);
        box(f.big ? '#9333ea' : '#e11d48', f.x - r - 4, f.y, 4, r);
        box(f.big ? '#9333ea' : '#e11d48', f.x + r, f.y, 4, r);
        box('#0a0a0a', f.x - r / 2 - 2, f.y - 3, 4, 4);
        box('#0a0a0a', f.x + r / 2 - 2, f.y - 3, 4, 4);
        box('#fef08a', f.x - r / 2 - 1, f.y - 2, 1, 1);
        box('#fef08a', f.x + r / 2 - 1, f.y - 2, 1, 1);
        if (f.locks) {
          drawBrackets(f.x - r - 7, f.y - r - 4, r * 2 + 14, r * 2 + 8);
        }
      }
      for (const m of s.mis) {
        m.trail.forEach(([a, b], i) =>
          box(`rgba(34,211,238,${i / 10})`, a - 2, b - 2, 4, 4)
        );
        if (m.t >= 0) box('#fff', m.x - 3, m.y - 3, 6, 6);
      }
      for (const wv of s.waves) {
        ctx!.strokeStyle = `rgba(34,211,238,${Math.max(0, wv.life / 0.28)})`;
        ctx!.lineWidth = 2;
        ctx!.beginPath();
        ctx!.arc(wv.x, wv.y, wv.r, 0, Math.PI * 2);
        ctx!.stroke();
      }
      for (const p of s.fx) box(p.col, p.x, p.y, 4, 4);
      for (const p of s.pops) text(p.v, p.x, p.y, 11, '#ece9e1');
      // Shared shaded BOT sprite at bottom defense position
      const botFrame = s.banner
        ? PETS.bot.frames.happy[0] ?? PETS.bot.frames.idle[0]
        : PETS.bot.frames.idle[0];
      if (botFrame) {
        const px = 3;
        const startX = 200 - Math.floor((PETS.bot.width * px) / 2);
        const startY = 349;
        botFrame.forEach((row, r) => {
          [...row].forEach((ch, c) => {
            if (ch !== '.') box(getPetColor('bot', ch), startX + c * px, startY + r * px, px, px);
          });
        });
      }
      if (finger) {
        box('rgba(34,211,238,.06)', 0, 0, 400, 400);
        box('#22d3ee', finger.x - 3, finger.y - 3, 6, 6);
        text('LOCKED ' + total() + ' / 20', 200, 329, 10, '#22d3ee');
        box('rgba(255,255,255,0.12)', 100, 334, 200, 3);
        box('#22d3ee', 100, 334, Math.max(0, 1 - (s.aim || 0) / 1.6) * 200, 3);
      }
      if (s.flash && !calm) box('rgba(239,68,68,.25)', 0, 0, 400, 400);
      if (s.flashW && !calm) box(`rgba(255,255,255,${s.flashW})`, 0, 0, 400, 400);
      if (s.banner) text((s.bn || 0) + 'x VOLLEY', 200, 230, 34, '#fbbf24');
      const front = s.foes.filter((f) => f.y > 0).slice(0, 5);
      if (s.on && !s.taught && !finger && !s.over && front.length > 1) {
        const q = ((performance.now() / 1600) % 1) * (front.length - 1);
        const i = q | 0;
        const a = front[i];
        const b = front[i + 1];
        if (a && b) {
          const gx = a.x + (b.x - a.x) * (q - i);
          const gy = a.y + (b.y - a.y) * (q - i);
          box('rgba(255,255,255,.8)', gx - 7, gy - 7, 14, 14);
          text('SWIPE ACROSS THEM, THEN LET GO', 200, 300, 10, 'rgba(236,233,225,0.75)');
        }
      }
      // Theme-matched drafting HUD
      text('SCORE', 14, 18, 9, 'rgba(236,233,225,0.5)', 'left');
      text(String(s.score), 54, 18, 11, '#ece9e1', 'left');
      text('WAVE', 178, 18, 9, 'rgba(236,233,225,0.5)', 'left');
      text(String(s.wave), 212, 18, 11, '#22d3ee', 'left');
      text('LIVES', 348, 18, 9, 'rgba(236,233,225,0.5)', 'right');
      text(String(s.lives), 386, 18, 11, s.lives <= 1 ? '#ff2b24' : '#ece9e1', 'right');
      text('BEST', 346, 392, 9, 'rgba(236,233,225,0.45)', 'right');
      text(String(Math.max(best, s.score)), 386, 392, 10, '#35f26a', 'right');

      if (!s.on) {
        box('rgba(10,10,10,0.85)', 24, 148, 352, 98);
        ctx!.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx!.lineWidth = 1;
        ctx!.strokeRect(24.5, 148.5, 351, 97);
        text('MISSILE LOCK', 200, 188, 22, '#ece9e1');
        text('SWIPE OVER ENEMIES, THEN LET GO', 200, 220, 10, 'rgba(236,233,225,0.65)');
      }
      if (s.over) {
        box('rgba(10,10,10,0.88)', 24, 148, 352, 102);
        ctx!.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx!.lineWidth = 1;
        ctx!.strokeRect(24.5, 148.5, 351, 101);
        text(s.won ? 'BOSS DESTROYED' : 'BASE OVERRUN', 200, 188, 20, s.won ? '#35f26a' : '#ff2b24');
        text(
          s.won
            ? 'SCORE ' + s.score + ' · TAP FOR LOOP ' + (s.loop + 1)
            : 'SCORE ' + s.score + ' · TAP TO RETRY',
          200,
          222,
          10,
          'rgba(236,233,225,0.75)'
        );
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
      if (s.over) {
        if (s.wait <= 0) {
          if (s.won) nextLoop();
          else reset();
        }
        return;
      }
      s.on = true;
      canvas.setPointerCapture(e.pointerId);
      finger = null;
      mark(point(e));
    };

    const onPointerMove = (e: PointerEvent) => {
      if (finger && !s.over) mark(point(e));
    };

    const onPointerUp = () => {
      releaseLock();
    };

    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
    };

    const onBlur = () => {
      if (s) {
        s.on = false;
        finger = null;
        for (const f of s.foes) f.locks = 0;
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
          aria-label="BOT Missile Lock game"
        />
      </div>
      <div className={styles.legend}>
        <span>Swipe across enemies to lock on. Let go to fire.</span>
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
