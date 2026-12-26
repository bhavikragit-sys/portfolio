'use client';

import { useEffect, useRef, useState } from 'react';
import { drawDraftingBackdrop, readBestScore, writeBestScore } from './types';
import {
  playError,
  playKey,
  playLevelUp,
  playMiss,
  playShatter,
} from './sfx';
import styles from './PlaygroundModal.module.scss';

const W = 640;
const H = 400;
const FIREWALL_Y = 342;
const WORDS_EASY = [
  'api', 'git', 'node', 'hash', 'loop', 'heap', 'rest', 'auth', 'byte', 'port',
  'code', 'list', 'json', 'http', 'ping', 'sync', 'test', 'lint', 'type', 'fork',
] as const;
const WORDS_MED = [
  'react', 'docker', 'kernel', 'socket', 'mutex', 'binary', 'rebase', 'lambda',
  'shader', 'stream', 'thread', 'vector', 'schema', 'cookie', 'cipher', 'router',
  'commit', 'buffer', 'matrix', 'struct', 'module', 'syntax', 'deploy', 'cache',
] as const;
const WORDS_HARD = [
  'debounce', 'postgres', 'callback', 'deadlock', 'pipeline', 'throttle',
  'compiler', 'protocol', 'endpoint', 'snapshot', 'checksum', 'manifest',
  'middleware', 'websocket', 'recursion', 'hydration',
] as const;

interface TargetWord {
  id: number;
  text: string;
  x: number;
  y: number;
  speed: number;
}
interface Beam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
}
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

export function RaceTypeGame({ onBestChange }: { onBestChange: (best: number) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onBestRef = useRef(onBestChange);
  const [hud, setHud] = useState({
    score: 0,
    best: 0,
    wpm: 0,
    acc: 100,
    mult: 1.0,
    lives: 3,
    level: 1,
    tierFlash: false,
  });
  const [status, setStatus] = useState<'playing' | 'over'>('playing');

  const statusRef = useRef<'playing' | 'over'>('playing');
  const restartRef = useRef<() => void>(() => {});

  useEffect(() => {
    onBestRef.current = onBestChange;
  }, [onBestChange]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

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

    let best = readBestScore('type');
    let score = 0;
    let lives = 3;
    let streak = 0;
    let mult = 1.0;
    let charsTyped = 0;
    let totalKeys = 0;
    let wordsCleared = 0;
    let level = 1;
    let tierFlashTimer = 0;
    let elapsed = 0;
    let nextId = 1;
    let spawnCd = 0.6;
    let shake = 0;

    let words: TargetWord[] = [];
    let beams: Beam[] = [];
    let particles: Particle[] = [];
    let lockedId: number | null = null;
    let typed = '';

    const lanes = [96, 208, 320, 432, 544];

    const syncHud = () => {
      const wpm = elapsed > 2 ? Math.round((charsTyped / 5) / (elapsed / 60)) : 0;
      const acc = totalKeys > 0 ? Math.round((charsTyped / totalKeys) * 100) : 100;
      if (score > best) {
        best = writeBestScore('type', score);
        onBestRef.current(best);
      }
      setHud({ score, best, wpm, acc, mult, lives, level, tierFlash: tierFlashTimer > 0 });
    };

    const spawnWord = () => {
      const maxConcurrent = level >= 5 ? 5 : level >= 3 ? 4 : 3;
      if (words.length >= maxConcurrent) return;

      // Avoid overlapping word spawns vertically or horizontally in the top band
      const usedLanes = new Set(words.filter((w) => w.y < 76).map((w) => w.x));
      const freeLanes = lanes.filter((lx) => !usedLanes.has(lx));
      if (freeLanes.length === 0) return;
      const x = freeLanes[Math.floor(Math.random() * freeLanes.length)]!;

      const tierPool =
        level <= 2 ? WORDS_EASY : level <= 4 ? WORDS_MED : WORDS_HARD;
      // Avoid duplicate starting letters among active words so target-lock stays unambiguous
      const activeStarts = new Set(words.map((w) => w.text[0]));
      const uniquePool = tierPool.filter((w) => !activeStarts.has(w[0]));
      const pool = uniquePool.length > 0 ? uniquePool : tierPool;
      const text = pool[Math.floor(Math.random() * pool.length)]!;
      const speedMult = Math.min(2.1, Math.pow(1.1, level - 1));
      // Slightly scale down fall speed for 8+ letter words so HARD stays fair
      const lengthFactor = text.length >= 8 ? 0.84 : 1;

      words.push({
        id: nextId++,
        text,
        x,
        y: -14,
        speed: (26 + Math.random() * 6) * speedMult * lengthFactor,
      });
    };

    const burst = (x: number, y: number, color: string) => {
      for (let i = 0; i < 16; i += 1) {
        const ang = (Math.PI * 2 * i) / 16;
        const spd = 60 + Math.random() * 120;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.35 + Math.random() * 0.25,
          color,
        });
      }
    };

    const resetAll = () => {
      score = 0;
      lives = 3;
      streak = 0;
      mult = 1.0;
      charsTyped = 0;
      totalKeys = 0;
      wordsCleared = 0;
      level = 1;
      tierFlashTimer = 0;
      elapsed = 0;
      spawnCd = 0.25;
      words = [];
      beams = [];
      particles = [];
      lockedId = null;
      typed = '';
      spawnWord();
      statusRef.current = 'playing';
      setStatus('playing');
      syncHud();
    };

    restartRef.current = resetAll;
    resetAll();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Escape') return; // let modal handle Escape

      if (statusRef.current === 'over') {
        if ((e.key === 'r' || e.key === 'R' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          resetAll();
        }
        return;
      }

      if (e.key === ' ' || e.key.startsWith('Arrow')) {
        e.preventDefault();
        return;
      }

      if (e.key === 'Backspace') {
        e.preventDefault();
        if (typed.length > 0) {
          typed = typed.slice(0, -1);
          if (typed.length === 0) lockedId = null;
        }
        return;
      }

      // IMPORTANT: Never treat R or P as restart/pause during active play so
      // words like "react", "docker", "proxy", and "promise" type seamlessly.
      if (e.key.length !== 1) return;
      const ch = e.key.toLowerCase();
      if (!/[a-z]/.test(ch)) return;

      if (lockedId !== null) {
        const target = words.find((w) => w.id === lockedId);
        if (!target) {
          lockedId = null;
          typed = '';
        } else if (target.text[typed.length] === ch) {
          totalKeys += 1;
          typed += ch;
          charsTyped += 1;
          if (typed === target.text) {
            beams.push({
              x1: W / 2,
              y1: FIREWALL_Y + 20,
              x2: target.x,
              y2: target.y,
              life: 0.22,
            });
            burst(target.x, target.y, '#35f26a');
            streak += 1;
            wordsCleared += 1;
            const nextLevel = 1 + Math.floor(wordsCleared / 6);
            if (nextLevel > level) {
              level = nextLevel;
              tierFlashTimer = 1.6;
              playLevelUp();
            } else {
              playShatter();
            }
            mult = streak >= 10 ? 2.0 : streak >= 5 ? 1.5 : 1.0;
            score += Math.round(target.text.length * 20 * mult);
            words = words.filter((w) => w.id !== target.id);
            lockedId = null;
            typed = '';
            shake = 2.6;
            syncHud();
          } else {
            playKey();
          }
          return;
        } else {
          totalKeys += 1;
          streak = 0;
          mult = 1.0;
          shake = 1.5;
          playError();
          syncHud();
          return;
        }
      }

      // Lock lowest (closest to firewall) word starting with typed letter
      totalKeys += 1;
      const candidates = words
        .filter((w) => w.text.startsWith(ch))
        .sort((a, b) => b.y - a.y);
      const first = candidates[0];
      if (first) {
        lockedId = first.id;
        typed = ch;
        charsTyped += 1;
        playKey();
      } else {
        streak = 0;
        mult = 1.0;
        playError();
        syncHud();
      }
    };

    window.addEventListener('keydown', onKeyDown);

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      let danger = false;
      if (statusRef.current === 'playing' && !document.hidden) {
        elapsed += dt;
        if (tierFlashTimer > 0) {
          tierFlashTimer = Math.max(0, tierFlashTimer - dt);
          if (tierFlashTimer === 0) syncHud();
        }
        spawnCd -= dt;
        if (spawnCd <= 0) {
          spawnWord();
          spawnCd = Math.max(0.95, 2.2 * Math.pow(0.86, level - 1));
        }

        for (let i = words.length - 1; i >= 0; i -= 1) {
          const w = words[i]!;
          w.y += w.speed * dt;
          if (w.y > FIREWALL_Y * 0.75) danger = true;
          if (w.y >= FIREWALL_Y) {
            burst(w.x, FIREWALL_Y, '#ff2b24');
            words.splice(i, 1);
            if (lockedId === w.id) {
              lockedId = null;
              typed = '';
            }
            lives -= 1;
            streak = 0;
            mult = 1.0;
            shake = 4;
            playMiss();
            if (lives <= 0) {
              statusRef.current = 'over';
              setStatus('over');
            }
            syncHud();
          }
        }
      }

      for (let i = beams.length - 1; i >= 0; i -= 1) {
        beams[i]!.life -= dt;
        if (beams[i]!.life <= 0) beams.splice(i, 1);
      }
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const pt = particles[i]!;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) particles.splice(i, 1);
      }
      shake = Math.max(0, shake - dt * 18);

      ctx.save();
      if (shake > 0.1) {
        ctx.translate(
          (Math.random() - 0.5) * shake * 2,
          (Math.random() - 0.5) * shake * 2
        );
      }

      drawDraftingBackdrop(ctx, W, H);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 1;
      ctx.font = '700 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      lanes.forEach((lx, idx) => {
        ctx.beginPath();
        ctx.moveTo(lx + 0.5, 0);
        ctx.lineTo(lx + 0.5, FIREWALL_Y);
        ctx.stroke();
        ctx.fillStyle = 'rgba(236, 233, 225, 0.22)';
        ctx.fillText(String(idx + 1).padStart(2, '0'), lx, 8);
      });

      if (danger) {
        const pulse = 0.08 + Math.sin(now * 0.015) * 0.05;
        ctx.fillStyle = `rgba(255, 43, 36, ${pulse.toFixed(3)})`;
        ctx.fillRect(0, FIREWALL_Y * 0.75, W, FIREWALL_Y * 0.25);
      }
      // Subtle horizontal firewall glow along y = 342
      const fwGlow = ctx.createLinearGradient(0, FIREWALL_Y - 12, 0, FIREWALL_Y + 4);
      fwGlow.addColorStop(0, 'rgba(255, 43, 36, 0)');
      fwGlow.addColorStop(1, danger ? 'rgba(255, 43, 36, 0.35)' : 'rgba(236, 233, 225, 0.12)');
      ctx.fillStyle = fwGlow;
      ctx.fillRect(0, FIREWALL_Y - 12, W, 16);
      ctx.fillStyle = danger ? '#ff2b24' : 'rgba(236, 233, 225, 0.42)';
      ctx.fillRect(0, FIREWALL_Y, W, 1);

      const locked = words.find((w) => w.id === lockedId);
      if (locked) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 43, 36, 0.65)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(W / 2, FIREWALL_Y + 20);
        ctx.lineTo(locked.x, locked.y + 8);
        ctx.stroke();
        ctx.restore();
      }

      for (const bm of beams) {
        ctx.strokeStyle = `rgba(53, 242, 106, ${(bm.life / 0.22).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bm.x1, bm.y1);
        ctx.lineTo(bm.x2, bm.y2);
        ctx.stroke();
      }

      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.textBaseline = 'middle';
      const hasLock = lockedId !== null;
      for (const w of words) {
        const isLocked = w.id === lockedId;
        const tw = ctx.measureText(w.text).width;
        const boxW = tw + 14;
        // Clamp strictly inside visible canvas bounds
        const clampedCenter = Math.max(boxW / 2 + 12, Math.min(W - boxW / 2 - 12, w.x));
        const startX = clampedCenter - tw / 2;

        ctx.save();
        if (hasLock && !isLocked) {
          ctx.globalAlpha = 0.7;
        }

        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(startX - 7, w.y - 11, boxW, 22);
        ctx.strokeStyle = isLocked ? '#ff2b24' : 'rgba(255, 255, 255, 0.24)';
        ctx.lineWidth = 1;
        ctx.strokeRect(startX - 6.5, w.y - 10.5, boxW - 1, 21);

        if (isLocked) {
          ctx.fillStyle = '#ff2b24';
          ctx.fillRect(startX - 10, w.y - 14, 3, 3);
          ctx.fillRect(startX + tw + 7, w.y - 14, 3, 3);
          ctx.fillRect(startX - 10, w.y + 11, 3, 3);
          ctx.fillRect(startX + tw + 7, w.y + 11, 3, 3);

          const matched = w.text.slice(0, typed.length);
          const rest = w.text.slice(typed.length);
          const mw = ctx.measureText(matched).width;
          ctx.textAlign = 'left';
          ctx.fillStyle = '#35f26a';
          ctx.fillText(matched, startX, w.y + 0.5);
          ctx.fillStyle = '#ece9e1';
          ctx.fillText(rest, startX + mw, w.y + 0.5);
        } else {
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ece9e1';
          ctx.fillText(w.text, clampedCenter, w.y + 0.5);
        }
        ctx.restore();
      }

      // Crisp notched pixel-turret silhouette matching STELLAR.SYS ship style
      const tx = W / 2;
      const ty = FIREWALL_Y + 26;
      const tpx = 3;
      const turretRows = [
        '....1....',
        '...111...',
        '...111...',
        '.1111111.',
        '111111111',
        '1.11111.1',
      ];
      ctx.fillStyle = '#ece9e1';
      turretRows.forEach((row, r) => {
        for (let c = 0; c < row.length; c += 1) {
          if (row[c] === '1') {
            ctx.fillRect(
              Math.round(tx - 13.5 + c * tpx),
              Math.round(ty - 9 + r * tpx),
              tpx,
              tpx
            );
          }
        }
      });
      ctx.fillStyle = hasLock ? '#ff2b24' : '#35f26a';
      ctx.fillRect(Math.round(tx - 1.5), Math.round(ty - 1.5), 3, 3);

      for (const pt of particles) {
        ctx.globalAlpha = Math.max(0, pt.life / 0.6);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x, pt.y, 3, 3);
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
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
          <span className={`${styles.hudItem} ${hud.tierFlash ? styles.hudGreen : ''}`}>
            {hud.tierFlash ? `LVL ${String(hud.level).padStart(2, '0')} · FASTER` : (
              <>LVL<strong>{String(hud.level).padStart(2, '0')}</strong></>
            )}
          </span>
          <span className={styles.hudItem}>
            WPM<strong>{hud.wpm}</strong>
          </span>
          <span className={styles.hudItem}>
            ACC<strong>{hud.acc}%</strong>
          </span>
          <span className={`${styles.hudItem} ${styles.hudGreen}`}>
            STREAK<strong>{hud.mult.toFixed(1)}x</strong>
          </span>
          <span className={`${styles.hudItem} ${styles.hudRed}`}>
            LIVES<strong>{hud.lives}</strong>
          </span>
        </div>
      </div>

      <div className={styles.canvasWrap}>
        <canvas ref={canvasRef} className={styles.canvas} tabIndex={0} />
        {status === 'over' && (
          <div className={styles.overlayMsg}>
            <div className={styles.overlayTitle}>FIREWALL BREACHED</div>
            <div className={styles.overlaySub}>
              {`SCORE ${hud.score} · BEST ${hud.best} · ${hud.wpm} WPM · ${hud.acc}% ACC`}
            </div>
            <button
              type="button"
              className={styles.playBtn}
              onClick={() => restartRef.current()}
            >
              RETRY
            </button>
          </div>
        )}
      </div>

      <div className={styles.legend}>
        <span>TYPE TO LOCK &amp; FIRE · BACKSPACE UNDO · ESC MENU</span>
        <span>RACE.TYPE</span>
      </div>
    </div>
  );
}
