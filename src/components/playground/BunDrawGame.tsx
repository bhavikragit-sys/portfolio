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
  playBirdBonk,
  playCarrot,
  playMiss,
  playPenGlide,
} from './sfx';
import styles from './PlaygroundModal.module.scss';

const W = 640;
const H = 400;
const GROUND_Y = 310;
const GRAVITY = 880;
const MAX_INK = 300;
const INK_REFILL = 100;

interface Pt {
  x: number;
  y: number;
}
interface StrokeLine {
  pts: Pt[];
  life: number;
  maxLife: number;
  hp: number;
}
interface GroundSeg {
  x1: number;
  x2: number;
}
interface Spike {
  x: number;
  w: number;
  h: number;
}
interface Carrot {
  x: number;
  y: number;
  taken: boolean;
}
interface Bird {
  x: number;
  y: number;
  vx: number;
  vy: number;
  stun: number;
  spin: number;
  alive: boolean;
}
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

function chaikinSmooth(raw: Pt[]): Pt[] {
  if (raw.length < 3) return raw;
  const out: Pt[] = [raw[0]!];
  for (let i = 0; i < raw.length - 1; i += 1) {
    const a = raw[i]!;
    const b = raw[i + 1]!;
    out.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 });
    out.push({ x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
  }
  out.push(raw[raw.length - 1]!);
  return out;
}

function closestPointOnSeg(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 < 0.0001) return { x: x1, y: y1, t: 0 };
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
  return { x: x1 + t * dx, y: y1 + t * dy, t };
}

export function BunDrawGame({ onBestChange }: { onBestChange: (best: number) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onBestRef = useRef(onBestChange);
  const [hud, setHud] = useState({ score: 0, best: 0, ink: MAX_INK, mult: 1 });
  const [status, setStatus] = useState<'playing' | 'paused' | 'over'>('playing');
  const [isTouch, setIsTouch] = useState(false);

  const statusRef = useRef<'playing' | 'paused' | 'over'>('playing');
  const restartRef = useRef<() => void>(() => {});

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

  const handleRestart = useCallback(() => restartRef.current(), []);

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
    const runFrames = PETS.bun.frames.chase.length > 0 ? PETS.bun.frames.chase : PETS.bun.frames.walk;

    let best = readBestScore('bun_draw');
    let score = 0;
    let dist = 0;
    let ink = MAX_INK;
    let carrotStreak = 0;
    let lastCarrotAt = -10;
    let shake = 0;
    let animTime = 0;

    let bx = 132;
    let by = GROUND_Y;
    let bvx = 175;
    let bvy = 0;
    let camX = 0;
    let grounded = true;
    let squash = 1;

    let segments: GroundSeg[] = [];
    let spikes: Spike[] = [];
    let carrots: Carrot[] = [];
    let birds: Bird[] = [];
    let lines: StrokeLine[] = [];
    let activeStroke: Pt[] | null = null;
    let particles: Particle[] = [];
    let worldGenX = 0;
    let lastPenSfxAt = 0;

    // 3-step slow-mo tutorial: Gap -> Spike -> Bird
    let tutStep: 0 | 1 | 2 | 3 = 0;
    let tutActive = false;

    const syncHud = () => {
      if (score > best) {
        best = writeBestScore('bun_draw', score);
        onBestRef.current(best);
      }
      const mult = Math.min(4, 1 + Math.floor(carrotStreak / 2));
      setHud({ score, best, ink: Math.round(ink), mult });
    };

    const burst = (x: number, y: number, color: string, count = 8) => {
      for (let i = 0; i < count; i += 1) {
        particles.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 140,
          vy: -30 - Math.random() * 110,
          life: 0.35 + Math.random() * 0.2,
          color,
        });
      }
    };

    const generateAhead = () => {
      while (worldGenX < camX + W + 420) {
        if (worldGenX === 0) {
          // Safe runway + Tutorial Step 1 (Gap), Step 2 (Spike), Step 3 (Bird)
          segments.push({ x1: 0, x2: 360 });
          // Gap at 360..470
          carrots.push({ x: 415, y: GROUND_Y - 38, taken: false });
          segments.push({ x1: 470, x2: 760 });
          // Spike at 660
          spikes.push({ x: 660, w: 30, h: 28 });
          carrots.push({ x: 675, y: GROUND_Y - 78, taken: false });
          segments.push({ x1: 760, x2: 1120 });
          // Homing bird spawns near 920
          birds.push({ x: 1090, y: GROUND_Y - 120, vx: -120, vy: 0, stun: 0, spin: 0, alive: true });
          carrots.push({ x: 960, y: GROUND_Y - 46, taken: false });
          worldGenX = 1120;
          continue;
        }

        const roll = Math.random();
        if (roll < 0.36) {
          // Gap with optional high carrots
          const gapW = 90 + Math.random() * 55;
          carrots.push({ x: worldGenX + gapW * 0.5, y: GROUND_Y - 44, taken: false });
          worldGenX += gapW;
          const runW = 210 + Math.random() * 120;
          segments.push({ x1: worldGenX, x2: worldGenX + runW });
          worldGenX += runW;
        } else if (roll < 0.72) {
          const runW = 240 + Math.random() * 120;
          segments.push({ x1: worldGenX, x2: worldGenX + runW });
          spikes.push({ x: worldGenX + 100, w: 28, h: 28 + Math.random() * 10 });
          carrots.push({ x: worldGenX + 114, y: GROUND_Y - 82, taken: false });
          worldGenX += runW;
        } else {
          const runW = 260 + Math.random() * 110;
          segments.push({ x1: worldGenX, x2: worldGenX + runW });
          birds.push({
            x: worldGenX + 260,
            y: GROUND_Y - 110 - Math.random() * 40,
            vx: -135,
            vy: 0,
            stun: 0,
            spin: 0,
            alive: true,
          });
          carrots.push({ x: worldGenX + 120, y: GROUND_Y - 52, taken: false });
          worldGenX += runW;
        }
      }
    };

    const resetAll = () => {
      score = 0;
      dist = 0;
      ink = MAX_INK;
      carrotStreak = 0;
      lastCarrotAt = -10;
      bx = 132;
      by = GROUND_Y;
      bvx = 175;
      bvy = 0;
      camX = 0;
      grounded = true;
      squash = 1;
      segments = [];
      spikes = [];
      carrots = [];
      birds = [];
      lines = [];
      activeStroke = null;
      particles = [];
      worldGenX = 0;
      tutStep = 0;
      tutActive = false;
      generateAhead();
      statusRef.current = 'playing';
      setStatus('playing');
      syncHud();
    };

    restartRef.current = resetAll;
    resetAll();

    const getWorldPos = (clientX: number, clientY: number): Pt => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / Math.max(1, rect.width)) * W + camX,
        y: ((clientY - rect.top) / Math.max(1, rect.height)) * H,
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'touch' && e.button !== 0) return;
      if (statusRef.current !== 'playing') return;
      canvas.setPointerCapture?.(e.pointerId);
      activeStroke = [getWorldPos(e.clientX, e.clientY)];
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!activeStroke || statusRef.current !== 'playing') return;
      if (ink <= 1) return;
      const p = getWorldPos(e.clientX, e.clientY);
      const prev = activeStroke[activeStroke.length - 1]!;
      const d = Math.hypot(p.x - prev.x, p.y - prev.y);
      // Point resampling (~8px spacing)
      if (d >= 8) {
        const cost = Math.min(ink, d * 0.52);
        ink -= cost;
        activeStroke.push(p);
        const nowMs = performance.now();
        if (nowMs - lastPenSfxAt > 65) {
          lastPenSfxAt = nowMs;
          playPenGlide(d / 30);
        }
      }
    };

    const finishStroke = () => {
      if (!activeStroke) return;
      if (activeStroke.length >= 2) {
        lines.push({
          pts: chaikinSmooth(activeStroke),
          life: 3.6,
          maxLife: 3.6,
          hp: 2,
        });
        if (tutActive) {
          tutActive = false;
          tutStep = (Math.min(3, tutStep + 1) as 0 | 1 | 2 | 3);
        }
      }
      activeStroke = null;
    };

    const onTouchMovePrevent = (e: TouchEvent) => e.preventDefault();

    const autoPause = () => {
      finishStroke();
      if (statusRef.current === 'playing') {
        statusRef.current = 'paused';
        setStatus('paused');
      }
    };

    const onVisibility = () => {
      if (document.hidden) autoPause();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const lower = e.key.toLowerCase();
      if (lower === 'p' && !e.repeat && statusRef.current !== 'over') {
        const next = statusRef.current === 'paused' ? 'playing' : 'paused';
        statusRef.current = next;
        setStatus(next);
      } else if (lower === 'r' && !e.repeat && (statusRef.current !== 'playing' || e.shiftKey)) {
        resetAll();
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', finishStroke);
    canvas.addEventListener('pointercancel', finishStroke);
    canvas.addEventListener('touchmove', onTouchMovePrevent, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', autoPause);
    document.addEventListener('visibilitychange', onVisibility);

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      if (statusRef.current === 'playing' && !document.hidden) {
        // Trigger slow-mo 3-step tutorial near first gap, spike, and bird
        if (tutStep === 0 && bx > 240 && bx < 360) tutActive = true;
        else if (tutStep === 1 && bx > 540 && bx < 660) tutActive = true;
        else if (tutStep === 2 && bx > 820 && bx < 980) tutActive = true;
        else tutActive = false;

        const dt = rawDt * (tutActive ? 0.35 : 1);
        animTime += dt;

        // Refill ink steadily
        ink = Math.min(MAX_INK, ink + INK_REFILL * dt);

        const prevX = bx;
        const prevY = by;

        const baseSpeed = Math.min(260, 175 + dist * 0.045);
        if (grounded) bvx += (baseSpeed - bvx) * Math.min(1, dt * 6);
        bvy += GRAVITY * dt;
        bx += bvx * dt;
        by += bvy * dt;

        let landed = false;
        let slopeAngle = 0;

        // Ground segments
        for (const seg of segments) {
          if (bx >= seg.x1 - 8 && bx <= seg.x2 + 8) {
            if (prevY <= GROUND_Y + 6 && by >= GROUND_Y && bvy >= 0) {
              if (!grounded && bvy > 220) {
                squash = 0.72;
                burst(bx, GROUND_Y, '#fecdd3', 6);
              }
              by = GROUND_Y;
              bvy = 0;
              landed = true;
            }
          }
        }

        // Continuous swept collision against all drawn lines (anti-tunneling)
        const allLines: StrokeLine[] = activeStroke && activeStroke.length >= 2
          ? [...lines, { pts: activeStroke, life: 1, maxLife: 1, hp: 2 }]
          : lines;

        for (const ln of allLines) {
          for (let i = 0; i < ln.pts.length - 1; i += 1) {
            const p1 = ln.pts[i]!;
            const p2 = ln.pts[i + 1]!;
            const minX = Math.min(p1.x, p2.x) - 10;
            const maxX = Math.max(p1.x, p2.x) + 10;
            if (bx < minX || bx > maxX) continue;

            const cp = closestPointOnSeg(bx, by, p1.x, p1.y, p2.x, p2.y);
            const prevCp = closestPointOnSeg(prevX, prevY, p1.x, p1.y, p2.x, p2.y);
            const wasAbove = prevY <= prevCp.y + 8;
            const nowBelow = by >= cp.y - 2 && by <= cp.y + 24;

            if (wasAbove && nowBelow && bvy >= -80) {
              if (!grounded && bvy > 200) {
                squash = 0.74;
                burst(bx, cp.y, '#fecdd3', 5);
              }
              by = cp.y;
              slopeAngle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
              // Slope-aware running + ramp launch preservation
              const slopeFactor = Math.sin(slopeAngle);
              bvx = Math.max(120, Math.min(310, bvx + slopeFactor * 180 * dt));
              if (slopeAngle < -0.18) {
                bvy = Math.tan(slopeAngle) * bvx * 0.96;
              } else {
                bvy = 0;
              }
              landed = true;
              break;
            }
          }
          if (landed) break;
        }

        if (grounded && !landed && bvy < -60) {
          squash = 1.24;
          burst(bx, by, '#fda4af', 5);
        }
        grounded = landed;
        squash += (1 - squash) * Math.min(1, rawDt * 10);

        camX = bx - 140;
        dist = Math.max(dist, Math.floor((bx - 132) / 18));
        score = Math.max(score, dist + Math.floor(carrotStreak * 5));
        generateAhead();

        // Fade old lines behind BUN
        for (let i = lines.length - 1; i >= 0; i -= 1) {
          lines[i]!.life -= rawDt;
          if (lines[i]!.life <= 0 || lines[i]!.hp <= 0) lines.splice(i, 1);
        }

        // Fall into gap -> Game Over
        if (by > H + 40) {
          playMiss();
          statusRef.current = 'over';
          setStatus('over');
          syncHud();
        }

        // Spike collisions
        for (const sp of spikes) {
          if (bx + 8 > sp.x + 3 && bx - 8 < sp.x + sp.w - 3 && by > GROUND_Y - sp.h + 4) {
            playMiss();
            shake = calm ? 0 : 4.5;
            burst(bx, by - 12, '#ff2b24', 18);
            statusRef.current = 'over';
            setStatus('over');
            syncHud();
          }
        }

        // Carrots
        for (const c of carrots) {
          if (c.taken) continue;
          if (Math.hypot(bx - c.x, by - 14 - c.y) < 26) {
            c.taken = true;
            ink = Math.min(MAX_INK, ink + 25);
            carrotStreak = animTime - lastCarrotAt < 4 ? carrotStreak + 1 : 1;
            lastCarrotAt = animTime;
            const mult = Math.min(4, 1 + Math.floor(carrotStreak / 2));
            score += 40 * mult;
            playCarrot(carrotStreak);
            burst(c.x, c.y, '#f97316', 8);
            syncHud();
          }
        }

        // Homing birds + physical deflection off drawn lines
        for (const b of birds) {
          if (!b.alive) continue;
          if (b.stun > 0) {
            b.stun -= dt;
            b.vy += 420 * dt;
            b.spin += 12 * dt;
          } else {
            const ang = Math.atan2(by - 16 - b.y, bx - b.x);
            b.vx += (Math.cos(ang) * 165 - b.vx) * Math.min(1, dt * 3);
            b.vy += (Math.sin(ang) * 165 - b.vy) * Math.min(1, dt * 3);
          }
          b.x += b.vx * dt;
          b.y += b.vy * dt;

          // Deflect off drawn lines!
          if (b.stun <= 0) {
            for (const ln of lines) {
              for (let i = 0; i < ln.pts.length - 1; i += 1) {
                const p1 = ln.pts[i]!;
                const p2 = ln.pts[i + 1]!;
                const cp = closestPointOnSeg(b.x, b.y, p1.x, p1.y, p2.x, p2.y);
                if (Math.hypot(b.x - cp.x, b.y - cp.y) < 15) {
                  b.stun = 1.2;
                  b.vx = 180;
                  b.vy = -190;
                  ln.hp -= 1;
                  score += 75;
                  playBirdBonk();
                  burst(b.x, b.y, '#22d3ee', 10);
                  if (!calm) shake = 2.4;
                  syncHud();
                  break;
                }
              }
              if (b.stun > 0) break;
            }
          }

          if (b.stun <= 0 && Math.hypot(b.x - bx, b.y - (by - 14)) < 20) {
            playMiss();
            shake = calm ? 0 : 4.5;
            burst(bx, by - 14, '#ff2b24', 18);
            statusRef.current = 'over';
            setStatus('over');
            syncHud();
          }

          if (b.x < camX - 80 || b.y > H + 60) b.alive = false;
        }

        // Prune offscreen world items
        segments = segments.filter((s) => s.x2 > camX - 100);
        spikes = spikes.filter((s) => s.x + s.w > camX - 100);
        carrots = carrots.filter((c) => !c.taken && c.x > camX - 80);
        birds = birds.filter((b) => b.alive);
        syncHud();
      }

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const pt = particles[i]!;
        pt.x += pt.vx * rawDt;
        pt.y += pt.vy * rawDt;
        pt.vy += 320 * rawDt;
        pt.life -= rawDt;
        if (pt.life <= 0) particles.splice(i, 1);
      }
      shake = Math.max(0, shake - rawDt * 18);

      // Render
      ctx.save();
      if (!calm && shake > 0.1) {
        ctx.translate(
          (Math.random() - 0.5) * shake * 2,
          (Math.random() - 0.5) * shake * 2
        );
      }

      drawDraftingBackdrop(ctx, W, H);

      ctx.save();
      ctx.translate(-camX, 0);

      // Ground segments
      ctx.fillStyle = '#181818';
      ctx.strokeStyle = 'rgba(236, 233, 225, 0.45)';
      ctx.lineWidth = 1;
      for (const seg of segments) {
        ctx.fillRect(seg.x1, GROUND_Y, seg.x2 - seg.x1, H - GROUND_Y);
        ctx.beginPath();
        ctx.moveTo(seg.x1, GROUND_Y + 0.5);
        ctx.lineTo(seg.x2, GROUND_Y + 0.5);
        ctx.stroke();
      }

      // Tutorial dashed guide lines
      if (tutActive) {
        ctx.save();
        ctx.strokeStyle = '#fda4af';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        if (tutStep === 0) {
          ctx.moveTo(350, GROUND_Y - 6);
          ctx.lineTo(480, GROUND_Y - 6);
        } else if (tutStep === 1) {
          ctx.moveTo(600, GROUND_Y - 4);
          ctx.lineTo(720, GROUND_Y - 68);
        } else if (tutStep === 2) {
          ctx.moveTo(920, GROUND_Y - 160);
          ctx.lineTo(960, GROUND_Y - 40);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Spikes
      for (const sp of spikes) {
        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(sp.x, GROUND_Y - sp.h, sp.w, sp.h);
        ctx.strokeStyle = '#ff2b24';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(sp.x + 0.5, GROUND_Y - sp.h + 0.5, sp.w - 1, sp.h - 1);
      }

      // Carrots
      for (const c of carrots) {
        if (c.taken) continue;
        ctx.fillStyle = '#f97316';
        ctx.fillRect(c.x - 4, c.y - 6, 8, 12);
        ctx.fillStyle = '#35f26a';
        ctx.fillRect(c.x - 3, c.y - 10, 6, 4);
      }

      // Birds
      for (const b of birds) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.spin);
        ctx.strokeStyle = b.stun > 0 ? '#8d8a84' : '#22d3ee';
        ctx.fillStyle = '#0a0a0a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-12, 0);
        ctx.lineTo(0, -8);
        ctx.lineTo(12, 0);
        ctx.lineTo(0, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Drawn lines
      const lowInk = ink < MAX_INK * 0.25;
      for (const ln of lines) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ln.life / ln.maxLife);
        ctx.strokeStyle = ln.hp < 2 ? '#fda4af' : '#f5f0e6';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ln.pts.forEach((p, idx) => {
          if (idx === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.stroke();
        ctx.restore();
      }

      if (activeStroke && activeStroke.length >= 2) {
        ctx.strokeStyle = lowInk ? '#fbbf24' : '#fda4af';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        activeStroke.forEach((p, idx) => {
          if (idx === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.stroke();
      }

      // BUN sprite with squash & stretch
      if (runFrames.length > 0) {
        const frame = runFrames[Math.floor(animTime * 11) % runFrames.length]!;
        const px = 2.8;
        const fh = frame.length * px * squash;
        const fw = (frame[0]?.length ?? 0) * px * (2 - squash);
        const ox = bx - fw / 2;
        const oy = by - fh;
        for (let r = 0; r < frame.length; r += 1) {
          const row = frame[r]!;
          for (let c = 0; c < row.length; c += 1) {
            const ch = row[c] ?? '.';
            if (ch === '.') continue;
            ctx.fillStyle = getPetColor('bun', ch);
            ctx.fillRect(
              ox + c * px * (2 - squash),
              oy + r * px * squash,
              px * (2 - squash),
              Math.max(1.5, px * squash)
            );
          }
        }
      }

      // Particles
      for (const pt of particles) {
        ctx.globalAlpha = Math.max(0, pt.life / 0.5);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x, pt.y, 3, 3);
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // Tutorial label
      if (tutActive) {
        const labels = [
          'DRAW A BRIDGE ACROSS THE GAP',
          'DRAW A RAMP OVER THE SPIKE',
          'DRAW A SHIELD TO BONK THE BIRD',
        ];
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fda4af';
        ctx.fillText(labels[tutStep] ?? '', W / 2, 42);
      }

      // Ink bar along top edge
      const inkFrac = Math.max(0, Math.min(1, ink / MAX_INK));
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(16, 12, 120, 5);
      ctx.fillStyle = lowInk ? '#fbbf24' : '#fda4af';
      ctx.fillRect(16, 12, Math.round(120 * inkFrac), 5);

      ctx.restore();
      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', finishStroke);
      canvas.removeEventListener('pointercancel', finishStroke);
      canvas.removeEventListener('touchmove', onTouchMovePrevent);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', autoPause);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <div className={styles.gameShell}>
      <div className={styles.hud}>
        <div className={styles.hudGroup}>
          <span className={styles.hudItem}>
            SCORE<strong>{String(hud.score).padStart(5, '0')}</strong>
          </span>
          <span className={`${styles.hudItem} ${styles.hudGreen}`}>
            BEST<strong>{String(hud.best).padStart(5, '0')}</strong>
          </span>
        </div>
        <div className={styles.hudGroup}>
          <span className={styles.hudItem}>
            INK<strong>{hud.ink}</strong>
          </span>
          <span className={`${styles.hudItem} ${styles.hudGreen}`}>
            MULT<strong>x{hud.mult}</strong>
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
        {status !== 'playing' && (
          <div className={styles.overlayMsg}>
            <div className={styles.overlayTitle}>
              {status === 'paused' ? 'PAUSED' : 'OFF THE GRID'}
            </div>
            <div className={styles.overlaySub}>
              {status === 'paused'
                ? 'Press P to resume'
                : `SCORE ${hud.score} · BEST ${hud.best}`}
            </div>
            <button
              type="button"
              className={styles.playBtn}
              onClick={() => {
                if (status === 'paused') {
                  statusRef.current = 'playing';
                  setStatus('playing');
                } else {
                  handleRestart();
                }
              }}
            >
              {status === 'paused' ? 'RESUME' : 'RETRY'}
            </button>
          </div>
        )}
      </div>

      <div className={styles.legend}>
        <span>{isTouch ? 'DRAG TO DRAW' : 'DRAG TO DRAW · P PAUSE · R RETRY'}</span>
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
