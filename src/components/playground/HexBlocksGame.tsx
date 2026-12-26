'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { drawDraftingBackdrop, readBestScore, writeBestScore } from './types';
import {
  playHardDrop,
  playKey,
  playLevelUp,
  playLineClear,
  playMiss,
  playRotate,
} from './sfx';
import styles from './PlaygroundModal.module.scss';

const W = 640;
const H = 400;
const COLS = 10;
const ROWS = 20;
const CELL = 18;
const WELL_W = COLS * CELL; // 180
const WELL_H = ROWS * CELL; // 360
const WELL_X = Math.floor((W - WELL_W) / 2); // 230
const WELL_Y = 20;

type PieceId = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

const PIECE_COLORS: Record<PieceId, string> = {
  I: '#22d3ee', // Cyan
  O: '#fbbf24', // Amber
  T: '#a855f7', // Violet
  S: '#35f26a', // Green
  Z: '#ff2b24', // Red
  J: '#3b82f6', // Blue
  L: '#f97316', // Orange
};

const SHAPES: Record<PieceId, number[][]> = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
};

const ALL_IDS: readonly PieceId[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

function rotateCW(matrix: number[][]): number[][] {
  const n = matrix.length;
  const out = Array.from({ length: n }, () => Array(n).fill(0));
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      out[c]![n - 1 - r] = matrix[r]![c] ?? 0;
    }
  }
  return out;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

export function HexBlocksGame({ onBestChange }: { onBestChange: (best: number) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onBestRef = useRef(onBestChange);
  const [hud, setHud] = useState({ score: 0, best: 0, lines: 0, level: 1 });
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

    let best = readBestScore('hex');
    let board: (PieceId | null)[][] = [];
    let bag: PieceId[] = [];
    let nextQueue: PieceId[] = [];
    let holdId: PieceId | null = null;
    let holdUsed = false;

    let curId: PieceId = 'T';
    let curMat: number[][] = SHAPES.T;
    let curX = 3;
    let curY = 0;

    let score = 0;
    let lines = 0;
    let level = 1;
    let combo = -1;
    let dropTimer = 0;
    let shake = 0;
    let clearFlashTimer = 0;
    let clearingRows: number[] = [];
    let particles: Particle[] = [];
    const held = new Set<string>();
    let softDrop = false;
    let moveRepeat = 0;

    const refillBag = () => {
      const next = [...ALL_IDS];
      for (let i = next.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j]!, next[i]!];
      }
      bag.push(...next);
    };

    const pullNext = (): PieceId => {
      if (bag.length < 4) refillBag();
      return bag.shift()!;
    };

    const ensureQueue = () => {
      while (nextQueue.length < 3) nextQueue.push(pullNext());
    };

    const syncHud = () => {
      if (score > best) {
        best = writeBestScore('hex', score);
        onBestRef.current(best);
      }
      setHud({ score, best, lines, level });
    };

    const collides = (mat: number[][], px: number, py: number): boolean => {
      for (let r = 0; r < mat.length; r += 1) {
        for (let c = 0; c < mat[r]!.length; c += 1) {
          if (!mat[r]![c]) continue;
          const bx = px + c;
          const by = py + r;
          if (bx < 0 || bx >= COLS || by >= ROWS) return true;
          if (by >= 0 && board[by]?.[bx] !== null) return true;
        }
      }
      return false;
    };

    const spawnPiece = (forced?: PieceId) => {
      ensureQueue();
      curId = forced ?? nextQueue.shift()!;
      ensureQueue();
      curMat = SHAPES[curId].map((row) => [...row]);
      curX = Math.floor((COLS - curMat[0]!.length) / 2);
      curY = curId === 'I' ? -1 : 0;
      holdUsed = false;

      if (collides(curMat, curX, curY)) {
        statusRef.current = 'over';
        setStatus('over');
        playMiss();
        syncHud();
      }
    };

    const getGhostY = (): number => {
      let gy = curY;
      while (!collides(curMat, curX, gy + 1)) gy += 1;
      return gy;
    };

    const burstRow = (rowIdx: number, colorList: (PieceId | null)[]) => {
      for (let c = 0; c < COLS; c += 1) {
        const id = colorList[c];
        const col = id ? PIECE_COLORS[id] : '#ece9e1';
        for (let k = 0; k < 2; k += 1) {
          particles.push({
            x: WELL_X + c * CELL + CELL / 2,
            y: WELL_Y + rowIdx * CELL + CELL / 2,
            vx: (Math.random() - 0.5) * 180,
            vy: -40 - Math.random() * 110,
            life: 0.35 + Math.random() * 0.2,
            color: col,
          });
        }
      }
    };

    const finishClear = () => {
      if (clearingRows.length === 0) return;
      const count = clearingRows.length;
      const kept = board.filter((_, idx) => !clearingRows.includes(idx));
      while (kept.length < ROWS) {
        kept.unshift(Array(COLS).fill(null));
      }
      board = kept;
      clearingRows = [];

      const base = [0, 100, 300, 500, 800][count] ?? 800;
      combo += 1;
      const comboBonus = combo > 0 ? combo * 50 * level : 0;
      score += base * level + comboBonus;
      lines += count;
      const nextLevel = 1 + Math.floor(lines / 10);
      if (nextLevel > level) {
        level = nextLevel;
        playLevelUp();
      } else {
        playLineClear(count);
      }
      syncHud();
      spawnPiece();
    };

    const lockPiece = () => {
      for (let r = 0; r < curMat.length; r += 1) {
        for (let c = 0; c < curMat[r]!.length; c += 1) {
          if (!curMat[r]![c]) continue;
          const by = curY + r;
          const bx = curX + c;
          if (by < 0) {
            statusRef.current = 'over';
            setStatus('over');
            playMiss();
            syncHud();
            return;
          }
          board[by]![bx] = curId;
        }
      }

      const full: number[] = [];
      for (let r = 0; r < ROWS; r += 1) {
        if (board[r]!.every((cell) => cell !== null)) full.push(r);
      }

      if (full.length > 0) {
        clearingRows = full;
        clearFlashTimer = 0.12;
        shake = full.length >= 4 ? 4 : 2.2;
        for (const r of full) burstRow(r, board[r]!);
      } else {
        combo = -1;
        playKey();
        spawnPiece();
      }
    };

    const tryMove = (dx: number, dy: number): boolean => {
      if (!collides(curMat, curX + dx, curY + dy)) {
        curX += dx;
        curY += dy;
        return true;
      }
      return false;
    };

    const tryRotate = () => {
      const nextMat = rotateCW(curMat);
      // Basic SRS-style wall kicks
      const kicks = [0, -1, 1, -2, 2];
      for (const kx of kicks) {
        if (!collides(nextMat, curX + kx, curY)) {
          curMat = nextMat;
          curX += kx;
          playRotate();
          return;
        }
      }
    };

    const hardDrop = () => {
      let dropped = 0;
      while (!collides(curMat, curX, curY + 1)) {
        curY += 1;
        dropped += 1;
      }
      score += dropped * 2;
      shake = 2;
      playHardDrop();
      lockPiece();
      syncHud();
    };

    const doHold = () => {
      if (holdUsed || clearFlashTimer > 0) return;
      const prevHold = holdId;
      holdId = curId;
      holdUsed = true;
      playKey();
      if (prevHold) spawnPiece(prevHold);
      else spawnPiece();
    };

    const resetAll = () => {
      board = Array.from({ length: ROWS }, () => Array<PieceId | null>(COLS).fill(null));
      bag = [];
      nextQueue = [];
      holdId = null;
      holdUsed = false;
      score = 0;
      lines = 0;
      level = 1;
      combo = -1;
      dropTimer = 0;
      clearFlashTimer = 0;
      clearingRows = [];
      particles = [];
      held.clear();
      softDrop = false;
      statusRef.current = 'playing';
      setStatus('playing');
      ensureQueue();
      spawnPiece();
      syncHud();
    };

    restartRef.current = resetAll;
    resetAll();

    const clearHeld = () => {
      held.clear();
      softDrop = false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', ' '].includes(e.key)) {
        e.preventDefault();
      }
      const lower = e.key.toLowerCase();

      if (lower === 'p' && !e.repeat) {
        if (statusRef.current !== 'over') {
          const next = statusRef.current === 'paused' ? 'playing' : 'paused';
          statusRef.current = next;
          setStatus(next);
        }
        return;
      }

      if (lower === 'r' && !e.repeat) {
        if (statusRef.current !== 'playing' || e.shiftKey) resetAll();
        return;
      }

      if (statusRef.current !== 'playing' || clearFlashTimer > 0) return;

      if (lower === 'arrowleft' || lower === 'a') {
        if (!held.has('left')) {
          tryMove(-1, 0);
          moveRepeat = 0.14;
        }
        held.add('left');
      }
      if (lower === 'arrowright' || lower === 'd') {
        if (!held.has('right')) {
          tryMove(1, 0);
          moveRepeat = 0.14;
        }
        held.add('right');
      }
      if (lower === 'arrowdown' || lower === 's') softDrop = true;
      if ((lower === 'arrowup' || lower === 'w' || lower === 'x') && !e.repeat) tryRotate();
      if (e.key === ' ' && !e.repeat) hardDrop();
      if ((lower === 'c' || e.key === 'Shift') && !e.repeat) doHold();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const lower = e.key.toLowerCase();
      if (lower === 'arrowleft' || lower === 'a') held.delete('left');
      if (lower === 'arrowright' || lower === 'd') held.delete('right');
      if (lower === 'arrowdown' || lower === 's') softDrop = false;
    };

    // Touch swipe/tap controls
    let touchStartX = 0;
    let touchStartY = 0;
    let touchMoved = false;

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'touch' && e.button !== 0) return;
      if (statusRef.current !== 'playing') return;
      touchStartX = e.clientX;
      touchStartY = e.clientY;
      touchMoved = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (statusRef.current !== 'playing' || clearFlashTimer > 0) return;
      if (e.buttons === 0 && e.pointerType !== 'touch') return;
      const dx = e.clientX - touchStartX;
      const dy = e.clientY - touchStartY;
      if (Math.abs(dx) > 22) {
        tryMove(dx > 0 ? 1 : -1, 0);
        touchStartX = e.clientX;
        touchMoved = true;
      }
      if (dy > 28) {
        if (!tryMove(0, 1)) lockPiece();
        touchStartY = e.clientY;
        touchMoved = true;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (statusRef.current !== 'playing' || clearFlashTimer > 0) return;
      if (!touchMoved && e.pointerType === 'touch') {
        tryRotate();
      }
    };

    const onVisibility = () => {
      if (document.hidden) clearHeld();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearHeld);
    document.addEventListener('visibilitychange', onVisibility);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);

    const drawCell = (
      x: number,
      y: number,
      size: number,
      color: string,
      ghost = false
    ) => {
      if (ghost) {
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.32;
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 1.5, y + 1.5, size - 3, size - 3);
        ctx.globalAlpha = 1;
        return;
      }
      ctx.fillStyle = color;
      ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.fillRect(x + 1, y + 1, size - 2, 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.fillRect(x + 1, y + size - 3, size - 2, 2);
    };

    const drawMiniPiece = (id: PieceId, bx: number, by: number, bw: number, bh: number) => {
      const mat = SHAPES[id];
      const sz = 11;
      const rows = mat.length;
      const cols = mat[0]!.length;
      let minR = rows, maxR = 0, minC = cols, maxC = 0;
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          if (mat[r]![c]) {
            minR = Math.min(minR, r);
            maxR = Math.max(maxR, r);
            minC = Math.min(minC, c);
            maxC = Math.max(maxC, c);
          }
        }
      }
      const pw = (maxC - minC + 1) * sz;
      const ph = (maxR - minR + 1) * sz;
      const ox = bx + (bw - pw) / 2 - minC * sz;
      const oy = by + (bh - ph) / 2 - minR * sz;
      for (let r = minR; r <= maxR; r += 1) {
        for (let c = minC; c <= maxC; c += 1) {
          if (mat[r]![c]) drawCell(ox + c * sz, oy + r * sz, sz, PIECE_COLORS[id]);
        }
      }
    };

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      if (statusRef.current === 'playing' && !document.hidden) {
        if (clearFlashTimer > 0) {
          clearFlashTimer -= dt;
          if (clearFlashTimer <= 0) finishClear();
        } else {
          // Horizontal DAS repeat
          if (held.has('left') || held.has('right')) {
            moveRepeat -= dt;
            if (moveRepeat <= 0) {
              tryMove(held.has('right') ? 1 : -1, 0);
              moveRepeat = 0.055;
            }
          }

          const baseInterval = Math.max(0.09, 0.72 * Math.pow(0.82, level - 1));
          const interval = softDrop ? Math.min(0.045, baseInterval * 0.14) : baseInterval;
          dropTimer += dt;
          if (dropTimer >= interval) {
            dropTimer = 0;
            if (tryMove(0, 1)) {
              if (softDrop) score += 1;
            } else {
              lockPiece();
            }
          }
        }
      }

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const pt = particles[i]!;
        pt.vy += 320 * dt;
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

      // Well matte backdrop + faint cell hairlines
      ctx.fillStyle = '#070707';
      ctx.fillRect(WELL_X, WELL_Y, WELL_W, WELL_H);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 1;
      for (let c = 1; c < COLS; c += 1) {
        ctx.beginPath();
        ctx.moveTo(WELL_X + c * CELL + 0.5, WELL_Y);
        ctx.lineTo(WELL_X + c * CELL + 0.5, WELL_Y + WELL_H);
        ctx.stroke();
      }
      for (let r = 1; r < ROWS; r += 1) {
        ctx.beginPath();
        ctx.moveTo(WELL_X, WELL_Y + r * CELL + 0.5);
        ctx.lineTo(WELL_X + WELL_W, WELL_Y + r * CELL + 0.5);
        ctx.stroke();
      }

      // Placed blocks
      for (let r = 0; r < ROWS; r += 1) {
        const isClearing = clearingRows.includes(r);
        for (let c = 0; c < COLS; c += 1) {
          const id = board[r]![c];
          if (!id) continue;
          const color = isClearing ? '#ece9e1' : PIECE_COLORS[id];
          drawCell(WELL_X + c * CELL, WELL_Y + r * CELL, CELL, color);
        }
      }

      // Ghost & active piece
      if (statusRef.current !== 'over' && clearFlashTimer <= 0) {
        const gy = getGhostY();
        for (let r = 0; r < curMat.length; r += 1) {
          for (let c = 0; c < curMat[r]!.length; c += 1) {
            if (!curMat[r]![c]) continue;
            if (gy + r >= 0) {
              drawCell(
                WELL_X + (curX + c) * CELL,
                WELL_Y + (gy + r) * CELL,
                CELL,
                PIECE_COLORS[curId],
                true
              );
            }
            if (curY + r >= 0) {
              drawCell(
                WELL_X + (curX + c) * CELL,
                WELL_Y + (curY + r) * CELL,
                CELL,
                PIECE_COLORS[curId]
              );
            }
          }
        }
      }

      // Crisp well border
      ctx.strokeStyle = 'rgba(236, 233, 225, 0.34)';
      ctx.lineWidth = 1;
      ctx.strokeRect(WELL_X - 0.5, WELL_Y - 0.5, WELL_W + 1, WELL_H + 1);

      // HOLD box (left)
      const holdX = WELL_X - 96;
      const holdY = WELL_Y;
      ctx.fillStyle = '#070707';
      ctx.fillRect(holdX, holdY, 76, 68);
      ctx.strokeStyle = holdUsed ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.28)';
      ctx.strokeRect(holdX + 0.5, holdY + 0.5, 75, 67);
      ctx.font = '700 8px "JetBrains Mono", monospace';
      ctx.fillStyle = '#8d8a84';
      ctx.textAlign = 'left';
      ctx.fillText('HOLD [C]', holdX + 6, holdY + 12);
      if (holdId) drawMiniPiece(holdId, holdX, holdY + 14, 76, 52);

      // NEXT box (right)
      const nextX = WELL_X + WELL_W + 20;
      const nextY = WELL_Y;
      ctx.fillStyle = '#070707';
      ctx.fillRect(nextX, nextY, 76, 174);
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.strokeRect(nextX + 0.5, nextY + 0.5, 75, 173);
      ctx.fillStyle = '#8d8a84';
      ctx.fillText('NEXT', nextX + 6, nextY + 12);
      nextQueue.slice(0, 3).forEach((pid, idx) => {
        drawMiniPiece(pid, nextX, nextY + 18 + idx * 50, 76, 46);
      });

      // Particles
      for (const pt of particles) {
        ctx.globalAlpha = Math.max(0, pt.life / 0.55);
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
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearHeld);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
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
            LINES<strong>{String(hud.lines).padStart(2, '0')}</strong>
          </span>
          <span className={`${styles.hudItem} ${styles.hudGreen}`}>
            LVL<strong>{String(hud.level).padStart(2, '0')}</strong>
          </span>
        </div>
      </div>

      <div className={styles.canvasWrap}>
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          style={{ touchAction: 'none' }}
          tabIndex={0}
        />
        {status !== 'playing' && (
          <div className={styles.overlayMsg}>
            <div className={styles.overlayTitle}>
              {status === 'paused' ? 'PAUSED' : 'STACK FULL'}
            </div>
            <div className={styles.overlaySub}>
              {status === 'paused'
                ? 'Press P to resume · Shift+R to restart'
                : `SCORE ${hud.score} · BEST ${hud.best} · LINES ${hud.lines} · LVL ${String(hud.level).padStart(2, '0')}`}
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
            ? 'SWIPE MOVE/DROP · TAP ROTATE · P PAUSE'
            : '←→ MOVE · ↑ ROTATE · ↓ SOFT · SPACE DROP · C HOLD'}
        </span>
        <span>HEX.BLOCKS</span>
      </div>
    </div>
  );
}
