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
  playExplosion,
  playLevelUp,
  playLock,
  playMiss,
  playMissileWhoosh,
  playVolleyHit,
} from './sfx';
import styles from './PlaygroundModal.module.scss';

const W = 640;
const H = 400;
const MAX_LOCKS = 20;

type TargetKind = 'drone' | 'bomb' | 'boss_node';

interface Target {
  id: number;
  kind: TargetKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  alive: boolean;
  flash: number;
  nodeIdx?: number;
}

interface Missile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetId: number;
  delay: number;
  trail: { x: number; y: number }[];
  alive: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

export function BotMissileGame({ onBestChange }: { onBestChange: (best: number) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onBestRef = useRef(onBestChange);
  const [hud, setHud] = useState({ score: 0, best: 0, wave: 1, lives: 3, locks: 0 });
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
    const botFrame = PETS.bot.frames.idle[0] ?? [];

    let best = readBestScore('missile');
    let score = 0;
    let wave = 1;
    let lives = 3;
    let invuln = 0;
    let nextId = 1;

    let targets: Target[] = [];
    let missiles: Missile[] = [];
    let particles: Particle[] = [];
    let lockedIds: number[] = [];

    let aiming = false;
    let aimTimer = 0;
    let aimPos = { x: W / 2, y: H / 2 };
    let firstVolleyDone = false;
    let volleyBanner = '';
    let volleyBannerTimer = 0;
    let waveBannerTimer = 1.1;
    let hitstop = 0;
    let flashAlpha = 0;
    let shake = 0;
    let bombTimer = 2.6;
    let bossActive = false;
    let bossX = W / 2;
    let bossDir = 1;
    let bossShotTimer = 1.8;
    let animTime = 0;

    const syncHud = () => {
      if (score > best) {
        best = writeBestScore('missile', score);
        onBestRef.current(best);
      }
      setHud({ score, best, wave, lives, locks: lockedIds.length });
    };

    const burst = (x: number, y: number, color: string, count = 12, speed = 150) => {
      for (let i = 0; i < count; i += 1) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const spd = (0.4 + Math.random() * 0.8) * speed;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.35 + Math.random() * 0.25,
          maxLife: 0.6,
          color,
        });
      }
    };

    const spawnWave = (wNum: number) => {
      targets = [];
      lockedIds = [];
      bossActive = false;
      waveBannerTimer = 1.1;
      bombTimer = Math.max(1.4, 2.8 - wNum * 0.2);

      if (wNum % 5 === 0) {
        // Wave 5 Boss: 8 weak points (2 locks each)
        bossActive = true;
        bossX = W / 2;
        bossDir = 1;
        bossShotTimer = 1.8;
        const offsets = [
          [-92, -16], [-58, -32], [-22, -38], [22, -38],
          [58, -32], [92, -16], [-44, 14], [44, 14],
        ];
        offsets.forEach(([ox, oy], idx) => {
          targets.push({
            id: nextId++,
            kind: 'boss_node',
            x: bossX + ox!,
            y: 112 + oy!,
            vx: 0,
            vy: 0,
            radius: 15,
            hp: 2,
            alive: true,
            flash: 0,
            nodeIdx: idx,
          });
        });
        return;
      }

      const count = Math.min(18, 6 + wNum * 2);
      for (let i = 0; i < count; i += 1) {
        const col = i % 6;
        const row = Math.floor(i / 6);
        const speed = 26 + wNum * 6 + Math.random() * 14;
        targets.push({
          id: nextId++,
          kind: 'drone',
          x: 96 + col * 88 + (Math.random() - 0.5) * 24,
          y: 54 + row * 52 + (Math.random() - 0.5) * 14,
          vx: (Math.random() < 0.5 ? -1 : 1) * speed,
          vy: (Math.random() - 0.5) * 14,
          radius: 16,
          hp: 1,
          alive: true,
          flash: 0,
        });
      }
    };

    const fireVolley = () => {
      if (lockedIds.length === 0) {
        aiming = false;
        aimTimer = 0;
        return;
      }
      firstVolleyDone = true;
      const count = lockedIds.length;
      const mult = count >= 15 ? 2.5 : count >= 10 ? 1.5 : 1.0;

      if (count >= 10) {
        volleyBanner = `VOLLEY x${count} (${mult.toFixed(1)}×)`;
        volleyBannerTimer = 1.1;
        playVolleyHit();
        if (!calm) {
          hitstop = 0.08;
          flashAlpha = 0.35;
          shake = 4.5;
        }
      }

      lockedIds.forEach((tid, idx) => {
        const fanAngle = -Math.PI / 2 + ((idx % 2 === 0 ? -1 : 1) * (0.4 + (idx % 5) * 0.2));
        missiles.push({
          x: W / 2,
          y: H - 48,
          vx: Math.cos(fanAngle) * 230,
          vy: Math.sin(fanAngle) * 230,
          targetId: tid,
          delay: idx * 0.04,
          trail: [],
          alive: true,
        });
      });

      lockedIds = [];
      aiming = false;
      aimTimer = 0;
      syncHud();
    };

    const tryLockAt = (px: number, py: number) => {
      if (lockedIds.length >= MAX_LOCKS) return;
      let bestTarget: Target | null = null;
      let bestDist = 42; // Soft hysteresis snap radius
      for (const t of targets) {
        if (!t.alive) continue;
        // Allow locking boss_nodes multiple times (2 locks each), bombs/drones once
        const lockCount = lockedIds.filter((id) => id === t.id).length;
        const maxForTarget = t.kind === 'boss_node' ? 2 : 1;
        if (lockCount >= maxForTarget) continue;
        const d = Math.hypot(t.x - px, t.y - py);
        if (d < bestDist) {
          bestDist = d;
          bestTarget = t;
        }
      }
      if (bestTarget) {
        lockedIds.push(bestTarget.id);
        playLock(lockedIds.length);
        syncHud();
      }
    };

    const resetAll = () => {
      score = 0;
      wave = 1;
      lives = 3;
      invuln = 0;
      missiles = [];
      particles = [];
      lockedIds = [];
      aiming = false;
      aimTimer = 0;
      volleyBannerTimer = 0;
      hitstop = 0;
      flashAlpha = 0;
      shake = 0;
      spawnWave(1);
      statusRef.current = 'playing';
      setStatus('playing');
      syncHud();
    };

    restartRef.current = resetAll;
    resetAll();

    const getPos = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const rawX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * W;
      const rawY = ((e.clientY - rect.top) / Math.max(1, rect.height)) * H;
      // Offset upward slightly on touch so thumb doesn't hide targets
      return {
        x: rawX,
        y: e.pointerType === 'touch' ? Math.max(16, rawY - 36) : rawY,
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'touch' && e.button !== 0) return;
      if (statusRef.current !== 'playing') return;
      canvas.setPointerCapture?.(e.pointerId);
      aiming = true;
      aimTimer = 0;
      aimPos = getPos(e);
      tryLockAt(aimPos.x, aimPos.y);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!aiming) return;
      aimPos = getPos(e);
      tryLockAt(aimPos.x, aimPos.y);
    };

    const onPointerUp = () => {
      if (!aiming) return;
      fireVolley();
    };

    const onTouchMovePrevent = (e: TouchEvent) => e.preventDefault();

    const autoPause = () => {
      aiming = false;
      aimTimer = 0;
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
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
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
        animTime += rawDt;
        flashAlpha = Math.max(0, flashAlpha - rawDt * 2.5);
        volleyBannerTimer = Math.max(0, volleyBannerTimer - rawDt);
        waveBannerTimer = Math.max(0, waveBannerTimer - rawDt);
        invuln = Math.max(0, invuln - rawDt);

        if (hitstop > 0) {
          hitstop = Math.max(0, hitstop - rawDt);
        } else {
          // Slow-mo aiming halves game speed & auto-fires at 1.6s
          if (aiming) {
            aimTimer += rawDt;
            if (aimTimer >= 1.6) fireVolley();
          }
          const dt = rawDt * (aiming ? 0.5 : 1);

          // Update boss sweep & weak points
          if (bossActive) {
            const aliveNodes = targets.filter((t) => t.kind === 'boss_node' && t.alive);
            const phase2 = aliveNodes.length <= 4;
            const bSpd = phase2 ? 128 : 68;
            bossX += bossDir * bSpd * dt;
            if (bossX < 130) {
              bossX = 130;
              bossDir = 1;
            } else if (bossX > W - 130) {
              bossX = W - 130;
              bossDir = -1;
            }
            const offsets = [
              [-92, -16], [-58, -32], [-22, -38], [22, -38],
              [58, -32], [92, -16], [-44, 14], [44, 14],
            ];
            for (const n of aliveNodes) {
              const off = offsets[n.nodeIdx ?? 0]!;
              n.x = bossX + off[0]!;
              n.y = 112 + off[1]! + (phase2 ? Math.sin(animTime * 4 + (n.nodeIdx ?? 0)) * 8 : 0);
            }

            bossShotTimer -= dt;
            if (bossShotTimer <= 0 && aliveNodes.length > 0) {
              bossShotTimer = phase2 ? 1.15 : 1.75;
              const src = aliveNodes[Math.floor(Math.random() * aliveNodes.length)]!;
              targets.push({
                id: nextId++,
                kind: 'bomb',
                x: src.x,
                y: src.y + 14,
                vx: (W / 2 - src.x) * 0.22,
                vy: 108,
                radius: 11,
                hp: 1,
                alive: true,
                flash: 0,
              });
            }
          }

          // Wave 2+ falling bombs
          if (wave >= 2 && !bossActive) {
            bombTimer -= dt;
            if (bombTimer <= 0) {
              bombTimer = Math.max(1.5, 3.0 - wave * 0.16);
              const bx = 64 + Math.random() * (W - 128);
              targets.push({
                id: nextId++,
                kind: 'bomb',
                x: bx,
                y: -12,
                vx: 0,
                vy: 92 + wave * 6,
                radius: 12,
                hp: 1,
                alive: true,
                flash: 0,
              });
            }
          }

          // Move targets
          for (const t of targets) {
            if (!t.alive) continue;
            if (t.flash > 0) t.flash = Math.max(0, t.flash - dt);
            if (t.kind === 'boss_node') continue;
            t.x += t.vx * dt;
            t.y += t.vy * dt;
            if (t.kind === 'drone') {
              if (t.x < 34 || t.x > W - 34) t.vx *= -1;
              if (t.y < 32 || t.y > 220) t.vy *= -1;
            } else if (t.y >= H - 46) {
              t.alive = false;
              burst(t.x, H - 46, '#ff2b24', 16, 170);
              if (invuln <= 0) {
                lives -= 1;
                invuln = 1.4;
                shake = 4.5;
                playMiss();
                if (lives <= 0) {
                  statusRef.current = 'over';
                  setStatus('over');
                }
                syncHud();
              }
            }
          }

          // Update homing missiles
          for (let i = missiles.length - 1; i >= 0; i -= 1) {
            const m = missiles[i]!;
            if (m.delay > 0) {
              m.delay -= dt;
              if (m.delay <= 0) playMissileWhoosh();
              continue;
            }

            let target = targets.find((t) => t.id === m.targetId && t.alive);
            // Dead-target fallback: steer to nearest live threat
            if (!target) {
              let minD = Infinity;
              for (const cand of targets) {
                if (!cand.alive) continue;
                const d = Math.hypot(cand.x - m.x, cand.y - m.y);
                if (d < minD) {
                  minD = d;
                  target = cand;
                }
              }
              if (target) m.targetId = target.id;
            }

            if (target) {
              const ang = Math.atan2(target.y - m.y, target.x - m.x);
              const desiredVx = Math.cos(ang) * 440;
              const desiredVy = Math.sin(ang) * 440;
              m.vx += (desiredVx - m.vx) * Math.min(1, dt * 11);
              m.vy += (desiredVy - m.vy) * Math.min(1, dt * 11);
            }

            m.x += m.vx * dt;
            m.y += m.vy * dt;
            m.trail.push({ x: m.x, y: m.y });
            if (m.trail.length > 10) m.trail.shift();

            if (!target) {
              burst(m.x, m.y, '#22d3ee', 6, 90);
              missiles.splice(i, 1);
              continue;
            }

            if (Math.hypot(target.x - m.x, target.y - m.y) < target.radius + 8) {
              missiles.splice(i, 1);
              target.hp -= 1;
              target.flash = 0.08;
              if (target.hp <= 0) {
                target.alive = false;
                playExplosion();
                const pts = target.kind === 'boss_node' ? 250 : target.kind === 'bomb' ? 150 : 100;
                score += pts;
                burst(target.x, target.y, target.kind === 'bomb' ? '#ff2b24' : '#22d3ee', 14, 170);
                // Bomb intercept shockwave damages nearby drones
                if (target.kind === 'bomb') {
                  for (const other of targets) {
                    if (other.alive && other.kind === 'drone' && Math.hypot(other.x - target.x, other.y - target.y) < 88) {
                      other.alive = false;
                      score += 100;
                      burst(other.x, other.y, '#fbbf24', 10, 140);
                    }
                  }
                }
                if (!calm) shake = Math.max(shake, target.kind === 'boss_node' ? 3.5 : 2.2);
                syncHud();
              } else {
                burst(target.x, target.y, '#ece9e1', 6, 110);
              }
            } else if (m.x < -40 || m.x > W + 40 || m.y < -40 || m.y > H + 40) {
              missiles.splice(i, 1);
            }
          }

          // Wave clear check
          const remaining = targets.filter((t) => t.alive && t.kind !== 'bomb');
          if (remaining.length === 0 && statusRef.current === 'playing') {
            if (bossActive) {
              burst(bossX, 112, '#ff2b24', 32, 240);
              burst(bossX, 112, '#fbbf24', 24, 190);
              score += 1000;
            }
            wave += 1;
            score += 200;
            playLevelUp();
            spawnWave(wave);
            syncHud();
          }
        }
      }

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const pt = particles[i]!;
        pt.x += pt.vx * rawDt;
        pt.y += pt.vy * rawDt;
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

      // Boss hull frame
      if (bossActive) {
        const phase2 = targets.filter((t) => t.kind === 'boss_node' && t.alive).length <= 4;
        ctx.strokeStyle = phase2 ? '#ff2b24' : 'rgba(236, 233, 225, 0.45)';
        ctx.lineWidth = 2;
        ctx.fillStyle = '#0c0c0c';
        ctx.beginPath();
        ctx.rect(bossX - 108, 62, 216, 78);
        ctx.fill();
        ctx.stroke();
        // Exposed pulsing core in Phase 2
        if (phase2) {
          const p = 10 + Math.sin(animTime * 10) * 3;
          ctx.fillStyle = 'rgba(255, 43, 36, 0.35)';
          ctx.beginPath();
          ctx.arc(bossX, 102, p + 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ff2b24';
          ctx.beginPath();
          ctx.arc(bossX, 102, p, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Targets
      for (const t of targets) {
        if (!t.alive) continue;
        const lockCount = lockedIds.filter((id) => id === t.id).length;

        if (t.kind === 'bomb') {
          ctx.fillStyle = t.flash > 0 ? '#ece9e1' : '#ff2b24';
          ctx.beginPath();
          ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0a0a0a';
          ctx.fillRect(t.x - 2, t.y - 5, 4, 10);
        } else if (t.kind === 'boss_node') {
          ctx.fillStyle = t.flash > 0 ? '#ece9e1' : t.hp === 2 ? '#fbbf24' : '#ff2b24';
          ctx.fillRect(t.x - 11, t.y - 11, 22, 22);
          ctx.strokeStyle = '#0a0a0a';
          ctx.strokeRect(t.x - 10.5, t.y - 10.5, 21, 21);
        } else {
          ctx.fillStyle = t.flash > 0 ? '#ece9e1' : '#0a0a0a';
          ctx.strokeStyle = '#a855f7';
          ctx.lineWidth = 1.5;
          ctx.fillRect(t.x - 12, t.y - 10, 24, 20);
          ctx.strokeRect(t.x - 12, t.y - 10, 24, 20);
          ctx.fillStyle = '#22d3ee';
          ctx.fillRect(t.x - 5, t.y - 3, 10, 6);
        }

        if (lockCount > 0) {
          ctx.strokeStyle = '#22d3ee';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(t.x - 17, t.y - 17, 34, 34);
          if (lockCount > 1) {
            ctx.font = '700 8px "JetBrains Mono", monospace';
            ctx.fillStyle = '#22d3ee';
            ctx.textAlign = 'right';
            ctx.fillText(`×${lockCount}`, t.x + 17, t.y - 20);
          }
        }
      }

      // Homing missile trails & heads
      for (const m of missiles) {
        if (m.delay > 0) continue;
        if (m.trail.length > 1) {
          ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          m.trail.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          ctx.stroke();
        }
        ctx.fillStyle = '#ece9e1';
        ctx.fillRect(m.x - 2.5, m.y - 2.5, 5, 5);
      }

      // BOT turret at bottom center
      const showBot = invuln <= 0 || Math.floor(invuln * 14) % 2 === 0;
      if (showBot && botFrame.length > 0) {
        const px = 2.8;
        const bw = (botFrame[0]?.length ?? 0) * px;
        const bh = botFrame.length * px;
        const ox = Math.round(W / 2 - bw / 2);
        const oy = Math.round(H - 36 - bh / 2);
        for (let r = 0; r < botFrame.length; r += 1) {
          const row = botFrame[r]!;
          for (let c = 0; c < row.length; c += 1) {
            const ch = row[c] ?? '.';
            if (ch === '.') continue;
            ctx.fillStyle = getPetColor('bot', ch);
            ctx.fillRect(ox + c * px, oy + r * px, px, px);
          }
        }
      }

      // Slow-mo cyan aiming ring & countdown
      if (aiming) {
        const frac = Math.max(0, 1 - aimTimer / 1.6);
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(aimPos.x, aimPos.y, 18 + frac * 14, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
        ctx.stroke();
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.fillStyle = '#22d3ee';
        ctx.textAlign = 'center';
        ctx.fillText(`${lockedIds.length}/${MAX_LOCKS}`, aimPos.x, aimPos.y - 26);
      } else if (!firstVolleyDone && statusRef.current === 'playing') {
        const gx = W / 2 + Math.sin(animTime * 2.4) * 110;
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(gx, 118, 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.font = '700 9.5px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(236, 233, 225, 0.6)';
        ctx.textAlign = 'center';
        ctx.fillText('DRAG ACROSS TARGETS → RELEASE TO FIRE', W / 2, 238);
      }

      // Banners
      ctx.textAlign = 'center';
      if (volleyBannerTimer > 0) {
        ctx.font = '700 16px "JetBrains Mono", monospace';
        ctx.fillStyle = `rgba(34, 211, 238, ${Math.min(1, volleyBannerTimer).toFixed(2)})`;
        ctx.fillText(volleyBanner, W / 2, H / 2);
      } else if (waveBannerTimer > 0) {
        ctx.font = '700 12px "JetBrains Mono", monospace';
        ctx.fillStyle = `rgba(236, 233, 225, ${Math.min(1, waveBannerTimer).toFixed(2)})`;
        ctx.fillText(
          wave % 5 === 0 ? `WAVE ${String(wave).padStart(2, '0')} · BOSS` : `WAVE ${String(wave).padStart(2, '0')}`,
          W / 2,
          28
        );
      }

      // Particles
      for (const pt of particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x, pt.y, 3, 3);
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
            LOCKS<strong>{hud.locks}/{MAX_LOCKS}</strong>
          </span>
          <span className={styles.hudItem}>
            WAVE<strong>{String(hud.wave).padStart(2, '0')}</strong>
          </span>
          <span className={`${styles.hudItem} ${styles.hudRed}`}>
            LIVES<strong>{hud.lives}</strong>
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
              {status === 'paused' ? 'PAUSED' : 'OVERRUN'}
            </div>
            <div className={styles.overlaySub}>
              {status === 'paused'
                ? 'Press P to resume'
                : `SCORE ${hud.score} · BEST ${hud.best} · WAVE ${String(hud.wave).padStart(2, '0')}`}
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
        <span>
          {isTouch
            ? 'DRAG TO LOCK · RELEASE TO FIRE'
            : 'DRAG TO LOCK · RELEASE TO FIRE · P PAUSE'}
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
