'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { drawDraftingBackdrop, readBestScore, writeBestScore } from './types';
import { PETS, getPetColor } from '@/data/pets';
import {
  playExplosion,
  playLaser,
  playLevelUp,
  playMiss,
  playMystery,
  playPowerUp,
} from './sfx';
import styles from './PlaygroundModal.module.scss';

// 2D binary sprite matrices (3 distinct enemy tiers, 2 marching frames each)
const SPRITE_ELITE: readonly string[][] = [
  ['..1...1..', '...1.1...', '..11111..', '.11.1.11.', '111111111', '1.11111.1', '1.1...1.1', '...1.1...'],
  ['..1...1..', '1..1.1..1', '1.11111.1', '111.1.111', '111111111', '.1111111.', '..1...1..', '.1.....1.'],
];
const SPRITE_BUG: readonly string[][] = [
  ['...111...', '.1111111.', '111111111', '11.111.11', '111111111', '..1.1.1..', '.1.....1.'],
  ['...111...', '.1111111.', '111111111', '11.111.11', '111111111', '.1.1.1.1.', '1.......1'],
];
const SPRITE_SHIELD: readonly string[][] = [
  ['..11111..', '.1111111.', '111111111', '11..1..11', '111111111', '.1.1.1.1.', '1..1.1..1'],
  ['..11111..', '.1111111.', '111111111', '11..1..11', '111111111', '..1...1..', '.1.1.1.1.'],
];
const SPRITE_SHIP: readonly string[] = [
  '....1....',
  '...111...',
  '...111...',
  '.1111111.',
  '111111111',
  '1.11111.1',
];
const SPRITE_MYSTERY: readonly string[] = [
  '..1111111..',
  '.111111111.',
  '11.1.1.1.11',
  '.111111111.',
  '..1.....1..',
];

const W = 640;
const H = 400;
const PX = 3;
const ENEMY_HALF_W = 13.5; // 9 * 3 / 2
const ENEMY_HALF_H = 12;
const PLAYER_Y = 368;
const PLAYER_HALF_W = 13.5;
const PLAYER_HALF_H = 9;

interface Enemy {
  x: number;
  y: number;
  tier: 0 | 1 | 2;
  alive: boolean;
  flash: number;
}
interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  enemy: boolean;
}
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}
interface ShieldBlock {
  x: number;
  y: number;
  hp: number;
}
interface PowerUp {
  x: number;
  y: number;
  kind: 'MULTI' | 'SHIELD';
}

export function StellarGame({ onBestChange }: { onBestChange: (best: number) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onBestRef = useRef(onBestChange);
  const [hud, setHud] = useState({ score: 0, best: 0, wave: 1, lives: 3 });
  const [status, setStatus] = useState<'playing' | 'paused' | 'over'>('playing');

  const heldKeysRef = useRef<Set<string>>(new Set());
  const touchTargetXRef = useRef<number | null>(null);
  const touchActiveRef = useRef(false);
  const statusRef = useRef<'playing' | 'paused' | 'over'>('playing');
  const restartRef = useRef<() => void>(() => {});
  const [isTouchLayout, setIsTouchLayout] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px), (pointer: coarse)');
    const sync = () => setIsTouchLayout(mq.matches);
    const t = window.setTimeout(sync, 0);
    mq.addEventListener('change', sync);
    return () => {
      window.clearTimeout(t);
      mq.removeEventListener('change', sync);
    };
  }, []);

  useEffect(() => {
    onBestRef.current = onBestChange;
  }, [onBestChange]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const handleRestart = useCallback(() => {
    restartRef.current();
  }, []);

  // Runs ONCE per mount — never restarts when score/best/props update
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let best = readBestScore('stellar');
    let score = 0;
    let wave = 1;
    let lives = 3;
    let playerX = W / 2;
    let fireCd = 0;
    let multiTimer = 0;
    let shieldTimer = 0;
    let invulnTimer = 0;
    let invDir = 1;
    let stepTimer = 0;
    let animFrame = 0;
    let enemyFireTimer = 0.9;
    let mysteryTimer = 11;
    let mystery: { active: boolean; x: number; dir: number; flash: number } = {
      active: false,
      x: -40,
      dir: 1,
      flash: 0,
    };
    let shake = 0;
    let waveFlash = 0;

    let enemies: Enemy[] = [];
    let bullets: Bullet[] = [];
    let particles: Particle[] = [];
    let shields: ShieldBlock[] = [];
    let powerUps: PowerUp[] = [];
    const stars = Array.from({ length: 34 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      s: 0.4 + Math.random() * 0.9,
    }));

    const buildShields = () => {
      shields = [];
      const centers = [140, 260, 380, 500];
      for (const cx of centers) {
        for (let r = 0; r < 3; r += 1) {
          for (let c = -3; c <= 3; c += 1) {
            if (r === 2 && Math.abs(c) < 2) continue;
            shields.push({ x: cx + c * 7, y: 316 + r * 7, hp: 3 });
          }
        }
      }
    };

    const spawnWave = (wNum: number) => {
      enemies = [];
      bullets = [];
      const rows = Math.min(5, 4 + Math.floor((wNum - 1) / 3));
      const cols = 9;
      // Start higher waves (wave >= 3) subtly closer with safe reaction room
      const startYOffset = wNum >= 3 ? Math.min(28, (wNum - 2) * 14) : 0;
      for (let r = 0; r < rows; r += 1) {
        const tier: 0 | 1 | 2 = r === 0 ? 0 : r <= 2 ? 1 : 2;
        for (let c = 0; c < cols; c += 1) {
          enemies.push({
            x: 112 + c * 52,
            y: 44 + startYOffset + r * 36,
            tier,
            alive: true,
            flash: 0.35,
          });
        }
      }
      invDir = 1;
      stepTimer = 0;
      waveFlash = 0.9;
    };

    const syncHud = () => {
      if (score > best) {
        best = writeBestScore('stellar', score);
        onBestRef.current(best);
      }
      setHud({ score, best, wave, lives });
    };

    const explode = (x: number, y: number, color: string, count = 12) => {
      for (let i = 0; i < count; i += 1) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const spd = 45 + Math.random() * 115;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.35 + Math.random() * 0.25,
          maxLife: 0.6,
          color,
          size: Math.random() > 0.5 ? 3 : 2,
        });
      }
    };

    const drawMatrix = (
      matrix: readonly string[],
      cx: number,
      cy: number,
      px: number,
      color: string
    ) => {
      const mw = (matrix[0]?.length ?? 0) * px;
      const mh = matrix.length * px;
      const ox = Math.round(cx - mw / 2);
      const oy = Math.round(cy - mh / 2);
      ctx.fillStyle = color;
      for (let r = 0; r < matrix.length; r += 1) {
        const row = matrix[r] ?? '';
        for (let c = 0; c < row.length; c += 1) {
          if (row[c] === '1') ctx.fillRect(ox + c * px, oy + r * px, px, px);
        }
      }
    };

    const resetAll = () => {
      score = 0;
      wave = 1;
      lives = 3;
      playerX = W / 2;
      fireCd = 0;
      multiTimer = 0;
      shieldTimer = 0;
      invulnTimer = 0;
      mysteryTimer = 11;
      mystery = { active: false, x: -40, dir: 1, flash: 0 };
      particles = [];
      powerUps = [];
      heldKeysRef.current.clear();
      touchTargetXRef.current = null;
      touchActiveRef.current = false;
      buildShields();
      spawnWave(1);
      statusRef.current = 'playing';
      setStatus('playing');
      syncHud();
    };

    restartRef.current = resetAll;
    resetAll();

    const clearHeld = () => {
      heldKeysRef.current.clear();
      touchActiveRef.current = false;
      touchTargetXRef.current = null;
    };

    const autoPause = () => {
      clearHeld();
      if (statusRef.current === 'playing') {
        statusRef.current = 'paused';
        setStatus('paused');
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(key)) {
        e.preventDefault();
      }
      const lower = key.toLowerCase();

      if (lower === 'p' && !e.repeat) {
        if (statusRef.current !== 'over') {
          const next = statusRef.current === 'paused' ? 'playing' : 'paused';
          statusRef.current = next;
          setStatus(next);
        }
        return;
      }

      if (lower === 'r' && !e.repeat) {
        // Require Game Over, Paused, or explicit Shift+R during active play
        if (statusRef.current !== 'playing' || e.shiftKey) {
          resetAll();
        }
        return;
      }

      if (lower === 'arrowleft' || lower === 'a') heldKeysRef.current.add('left');
      if (lower === 'arrowright' || lower === 'd') heldKeysRef.current.add('right');
      if (key === ' ') heldKeysRef.current.add('fire');
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const lower = e.key.toLowerCase();
      if (lower === 'arrowleft' || lower === 'a') heldKeysRef.current.delete('left');
      if (lower === 'arrowright' || lower === 'd') heldKeysRef.current.delete('right');
      if (e.key === ' ') heldKeysRef.current.delete('fire');
    };

    const onVisibility = () => {
      if (document.hidden) autoPause();
    };
    const onTouchMovePrevent = (e: TouchEvent) => {
      e.preventDefault();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', autoPause);
    document.addEventListener('visibilitychange', onVisibility);

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      if (statusRef.current === 'playing' && !document.hidden) {
        const keys = heldKeysRef.current;
        if (touchTargetXRef.current !== null) {
          // Smooth responsive horizontal tracking to finger position
          playerX += (touchTargetXRef.current - playerX) * Math.min(1, dt * 24);
          playerX = Math.max(24, Math.min(W - 24, playerX));
        } else {
          const move = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0);
          playerX = Math.max(24, Math.min(W - 24, playerX + move * 285 * dt));
        }

        fireCd = Math.max(0, fireCd - dt);
        multiTimer = Math.max(0, multiTimer - dt);
        shieldTimer = Math.max(0, shieldTimer - dt);
        invulnTimer = Math.max(0, invulnTimer - dt);
        waveFlash = Math.max(0, waveFlash - dt);

        if ((keys.has('fire') || touchActiveRef.current) && fireCd <= 0) {
          fireCd = multiTimer > 0 ? 0.19 : 0.24;
          playLaser();
          if (multiTimer > 0) {
            bullets.push(
              { x: playerX, y: PLAYER_Y - 12, vx: 0, vy: -420, enemy: false },
              { x: playerX - 8, y: PLAYER_Y - 8, vx: -62, vy: -400, enemy: false },
              { x: playerX + 8, y: PLAYER_Y - 8, vx: 62, vy: -400, enemy: false }
            );
          } else {
            bullets.push({ x: playerX, y: PLAYER_Y - 12, vx: 0, vy: -430, enemy: false });
          }
        }

        for (const s of stars) {
          s.y += (14 + s.s * 18) * dt;
          if (s.y > H) {
            s.y = -2;
            s.x = Math.random() * W;
          }
        }

        // Tempo-synced marching scaled asymptotically per wave (capped at ~2.8x Wave 1)
        const aliveList = enemies.filter((e) => e.alive);
        const waveSpeedMult = Math.min(2.8, Math.pow(1.14, wave - 1));
        const densityFactor = 0.35 + 0.65 * (aliveList.length / Math.max(1, enemies.length));
        const tempo = Math.max(0.11, (0.58 * densityFactor) / waveSpeedMult);
        stepTimer += dt;
        if (stepTimer >= tempo && aliveList.length > 0) {
          stepTimer = 0;
          animFrame = animFrame === 0 ? 1 : 0;

          let willHitEdge = false;
          for (const en of aliveList) {
            const nx = en.x + invDir * 12;
            if (nx < 28 || nx > W - 28) {
              willHitEdge = true;
              break;
            }
          }

          if (willHitEdge) {
            invDir *= -1;
            let breached = false;
            for (const en of aliveList) {
              en.y += 14;
              if (en.y + ENEMY_HALF_H >= 306) breached = true;
            }
            if (breached) {
              lives = 0;
              statusRef.current = 'over';
              setStatus('over');
              syncHud();
            }
          } else {
            for (const en of aliveList) {
              en.x += invDir * 12;
            }
          }
        }

        for (const en of aliveList) {
          if (en.flash > 0) en.flash = Math.max(0, en.flash - dt);
        }

        // Periodic high-value Mystery Ship across top row
        if (!mystery.active) {
          mysteryTimer -= dt;
          if (mysteryTimer <= 0) {
            mysteryTimer = 15 + Math.random() * 7;
            mystery.dir = Math.random() < 0.5 ? 1 : -1;
            mystery.x = mystery.dir > 0 ? -36 : W + 36;
            mystery.flash = 0;
            mystery.active = true;
            playMystery();
          }
        } else {
          mystery.x += mystery.dir * 135 * dt;
          if (mystery.flash > 0) mystery.flash = Math.max(0, mystery.flash - dt);
          if (mystery.x < -50 || mystery.x > W + 50) {
            mystery.active = false;
          }
        }

        const maxEnemyBolts = wave >= 5 ? 4 : wave >= 3 ? 3 : 2;
        const activeEnemyBolts = bullets.reduce((acc, b) => acc + (b.enemy ? 1 : 0), 0);
        enemyFireTimer -= dt;
        if (enemyFireTimer <= 0 && aliveList.length > 0 && activeEnemyBolts < maxEnemyBolts) {
          enemyFireTimer = Math.max(0.38, 1.08 * Math.pow(0.88, wave - 1));
          const shooter = aliveList[Math.floor(Math.random() * aliveList.length)]!;
          bullets.push({
            x: shooter.x,
            y: shooter.y + ENEMY_HALF_H,
            vx: 0,
            vy: Math.min(310, 200 + (wave - 1) * 16),
            enemy: true,
          });
        }

        for (let i = bullets.length - 1; i >= 0; i -= 1) {
          const b = bullets[i]!;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.y < -12 || b.y > H + 12) {
            bullets.splice(i, 1);
            continue;
          }

          // Shield AABB collision
          let hitShield = false;
          for (let s = shields.length - 1; s >= 0; s -= 1) {
            const sh = shields[s]!;
            if (Math.abs(b.x - sh.x) <= 4.5 && Math.abs(b.y - sh.y) <= 6) {
              sh.hp -= 1;
              explode(sh.x, sh.y, '#ece9e1', 3);
              if (sh.hp <= 0) shields.splice(s, 1);
              bullets.splice(i, 1);
              hitShield = true;
              break;
            }
          }
          if (hitShield) continue;

          if (!b.enemy) {
            // Check Mystery Ship hit
            if (
              mystery.active &&
              Math.abs(b.x - mystery.x) <= 18 &&
              Math.abs(b.y - 24) <= 10
            ) {
              mystery.active = false;
              bullets.splice(i, 1);
              const bonus = [300, 400, 500][Math.floor(Math.random() * 3)]!;
              score += bonus;
              shake = 4;
              playExplosion();
              explode(mystery.x, 24, '#ff2b24', 18);
              powerUps.push({
                x: mystery.x,
                y: 28,
                kind: Math.random() < 0.6 ? 'MULTI' : 'SHIELD',
              });
              syncHud();
              continue;
            }

            for (const en of enemies) {
              if (!en.alive) continue;
              if (
                Math.abs(b.x - en.x) <= ENEMY_HALF_W + 1.5 &&
                Math.abs(b.y - en.y) <= ENEMY_HALF_H + 3
              ) {
                en.alive = false;
                bullets.splice(i, 1);
                const pts = en.tier === 0 ? 150 : en.tier === 1 ? 100 : 60;
                const col =
                  en.tier === 0 ? '#ff2b24' : en.tier === 1 ? '#35f26a' : '#ece9e1';
                score += pts;
                shake = 3;
                playExplosion();
                explode(en.x, en.y, '#ece9e1', 5);
                explode(en.x, en.y, col, 12);
                if (Math.random() < 0.14) {
                  powerUps.push({
                    x: en.x,
                    y: en.y,
                    kind: Math.random() < 0.55 ? 'MULTI' : 'SHIELD',
                  });
                }
                syncHud();
                break;
              }
            }
          } else if (
            invulnTimer <= 0 &&
            Math.abs(b.x - playerX) <= PLAYER_HALF_W + 1.5 &&
            Math.abs(b.y - PLAYER_Y) <= PLAYER_HALF_H + 3
          ) {
            bullets.splice(i, 1);
            if (shieldTimer > 0) {
              explode(playerX, PLAYER_Y - 8, '#35f26a', 8);
              playPowerUp();
              shieldTimer = 0;
              invulnTimer = 0.6;
            } else {
              lives -= 1;
              invulnTimer = 1.4;
              shake = 4;
              playMiss();
              explode(playerX, PLAYER_Y, '#ff2b24', 18);
              if (lives <= 0) {
                statusRef.current = 'over';
                setStatus('over');
              }
              syncHud();
            }
          }
        }

        // Power-up AABB matching 40x16 chip
        for (let i = powerUps.length - 1; i >= 0; i -= 1) {
          const p = powerUps[i]!;
          p.y += 88 * dt;
          if (
            Math.abs(p.x - playerX) <= 20 + PLAYER_HALF_W &&
            Math.abs(p.y - PLAYER_Y) <= 8 + PLAYER_HALF_H
          ) {
            if (p.kind === 'MULTI') multiTimer = 6.5;
            else shieldTimer = 8;
            playPowerUp();
            explode(p.x, p.y, '#35f26a', 10);
            powerUps.splice(i, 1);
            continue;
          }
          if (p.y > H + 20) powerUps.splice(i, 1);
        }

        if (enemies.every((e) => !e.alive)) {
          wave += 1;
          score += 200;
          playLevelUp();
          spawnWave(wave);
          syncHud();
        }
      }

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const pt = particles[i]!;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) particles.splice(i, 1);
      }
      shake = Math.max(0, shake - dt * 18);

      // Render
      ctx.save();
      if (shake > 0.1) {
        ctx.translate(
          (Math.random() - 0.5) * shake * 2,
          (Math.random() - 0.5) * shake * 2
        );
      }

      drawDraftingBackdrop(ctx, W, H);

      ctx.fillStyle = 'rgba(236, 233, 225, 0.16)';
      for (const s of stars) {
        ctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 2);
      }

      // Draw shields & optional Mystery Ship
      if (mystery.active) {
        drawMatrix(SPRITE_MYSTERY, mystery.x, 24, 3, mystery.flash > 0 ? '#ece9e1' : '#ff2b24');
      }

      for (const sh of shields) {
        if (sh.hp === 3) {
          ctx.fillStyle = 'rgba(53, 242, 106, 0.28)';
          ctx.fillRect(sh.x - 3, sh.y - 3, 6, 6);
          ctx.fillStyle = '#35f26a';
          ctx.fillRect(sh.x - 3, sh.y - 3, 6, 1);
        } else if (sh.hp === 2) {
          ctx.fillStyle = '#8d8a84';
          ctx.fillRect(sh.x - 3, sh.y - 3, 6, 6);
        } else {
          ctx.fillStyle = 'rgba(255,43,36,0.78)';
          ctx.fillRect(sh.x - 3, sh.y - 3, 6, 6);
        }
      }

      for (const en of enemies) {
        if (!en.alive) continue;
        const spr =
          en.tier === 0
            ? SPRITE_ELITE[animFrame]!
            : en.tier === 1
            ? SPRITE_BUG[animFrame]!
            : SPRITE_SHIELD[animFrame]!;
        const col =
          en.flash > 0
            ? '#ece9e1'
            : en.tier === 0
            ? '#ff2b24'
            : en.tier === 1
            ? '#35f26a'
            : '#ece9e1';
        drawMatrix(spr, en.x, en.y, PX, col);
      }

      ctx.font = '700 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const p of powerUps) {
        const chipCol = p.kind === 'MULTI' ? '#fbbf24' : '#22d3ee';
        ctx.fillStyle = '#0a0a0a';
        ctx.strokeStyle = chipCol;
        ctx.lineWidth = 1;
        ctx.fillRect(p.x - 20, p.y - 8, 40, 16);
        ctx.strokeRect(p.x - 20, p.y - 8, 40, 16);
        ctx.fillStyle = chipCol;
        ctx.fillText(p.kind, p.x, p.y + 0.5);
      }

      for (const b of bullets) {
        if (b.enemy) {
          ctx.fillStyle = 'rgba(255, 43, 36, 0.32)';
          ctx.fillRect(b.x - 1, b.y - 12, 2, 10);
          ctx.fillStyle = '#ff2b24';
          ctx.fillRect(b.x - 1.5, b.y - 3, 3, 7);
        } else {
          ctx.fillStyle = 'rgba(53, 242, 106, 0.3)';
          ctx.fillRect(b.x - 1, b.y + 4, 2, 10);
          ctx.fillStyle = multiTimer > 0 ? '#ff2b24' : '#35f26a';
          ctx.fillRect(b.x - 1.5, b.y - 4, 3, 8);
        }
      }

      // Invulnerability blink after hit — BOT sprite (#ece9e1 chassis + #22d3ee visor)
      const showShip = invulnTimer <= 0 || Math.floor(invulnTimer * 16) % 2 === 0;
      if (showShip) {
        // Faint vertical dashed sightline extending ~40px upward from the barrel
        ctx.save();
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.28)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(Math.round(playerX) + 0.5, PLAYER_Y - 14);
        ctx.lineTo(Math.round(playerX) + 0.5, PLAYER_Y - 54);
        ctx.stroke();
        ctx.restore();

        const botFrame = PETS.bot.frames.idle[0] ?? SPRITE_SHIP;
        const bpx = 2.6;
        const bw = (botFrame[0]?.length ?? 0) * bpx;
        const bh = botFrame.length * bpx;
        const ox = Math.round(playerX - bw / 2);
        const oy = Math.round(PLAYER_Y - bh / 2);
        for (let r = 0; r < botFrame.length; r += 1) {
          const row = botFrame[r] ?? '';
          for (let c = 0; c < row.length; c += 1) {
            const ch = row[c] ?? '.';
            if (ch === '.') continue;
            ctx.fillStyle = getPetColor('bot', ch);
            ctx.fillRect(ox + c * bpx, oy + r * bpx, bpx, bpx);
          }
        }
      }
      if (shieldTimer > 0) {
        ctx.strokeStyle = '#35f26a';
        ctx.lineWidth = 1;
        ctx.strokeRect(playerX - 18, PLAYER_Y - 15, 36, 26);
      }

      if (waveFlash > 0) {
        ctx.fillStyle = `rgba(236, 233, 225, ${Math.min(1, waveFlash * 1.15).toFixed(2)})`;
        ctx.font = '700 11px "JetBrains Mono", monospace';
        const label =
          wave > 1
            ? `WAVE ${String(wave).padStart(2, '0')} · SPEED UP`
            : 'WAVE 01';
        ctx.fillText(label, W / 2, 22);
      }

      for (const pt of particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      rafId = window.requestAnimationFrame(loop);
    };

    const updateTouchTarget = (clientX: number) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0) return;
      const mapped = ((clientX - rect.left) / rect.width) * W;
      touchTargetXRef.current = Math.max(24, Math.min(W - 24, mapped));
    };

    const onCanvasPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'touch' && e.button !== 0) return;
      if (statusRef.current !== 'playing') return;
      canvas.setPointerCapture?.(e.pointerId);
      touchActiveRef.current = true;
      updateTouchTarget(e.clientX);
    };

    const onCanvasPointerMove = (e: PointerEvent) => {
      if (!touchActiveRef.current) return;
      updateTouchTarget(e.clientX);
    };

    const onCanvasPointerUp = () => {
      touchActiveRef.current = false;
      touchTargetXRef.current = null;
    };

    canvas.addEventListener('pointerdown', onCanvasPointerDown);
    canvas.addEventListener('pointermove', onCanvasPointerMove);
    canvas.addEventListener('pointerup', onCanvasPointerUp);
    canvas.addEventListener('pointercancel', onCanvasPointerUp);
    canvas.addEventListener('touchmove', onTouchMovePrevent, { passive: false });

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', autoPause);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('pointerdown', onCanvasPointerDown);
      canvas.removeEventListener('pointermove', onCanvasPointerMove);
      canvas.removeEventListener('pointerup', onCanvasPointerUp);
      canvas.removeEventListener('pointercancel', onCanvasPointerUp);
      canvas.removeEventListener('touchmove', onTouchMovePrevent);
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
            WAVE<strong>{String(hud.wave).padStart(2, '0')}</strong>
          </span>
          <span
            className={`${styles.hudItem} ${styles.hudRed}`}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <span>LIVES</span>
            <span
              aria-label={`${hud.lives} lives remaining`}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              {Array.from({ length: Math.max(0, hud.lives) }).map((_, i) => (
                <svg
                  key={i}
                  viewBox="0 0 9 6"
                  width="12"
                  height="8"
                  shapeRendering="crispEdges"
                  aria-hidden="true"
                >
                  <path
                    fill="#ece9e1"
                    d="M2 0h5v1H2zM1 1h7v4H1zM2 5h2v1H2zM5 5h2v1H5z"
                  />
                  <rect x="2" y="2" width="5" height="2" fill="#0a0a0a" />
                  <rect x="3" y="2" width="1" height="2" fill="#22d3ee" />
                  <rect x="5" y="2" width="1" height="2" fill="#22d3ee" />
                </svg>
              ))}
            </span>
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
              {status === 'paused' ? 'PAUSED' : 'GAME OVER'}
            </div>
            <div className={styles.overlaySub}>
              {status === 'paused'
                ? 'Press P to resume · Shift+R to restart'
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
          {isTouchLayout
            ? 'DRAG TO MOVE · AUTO-FIRE'
            : '←→ / AD MOVE · SPACE FIRE · P PAUSE · SHIFT+R RESTART'}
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
