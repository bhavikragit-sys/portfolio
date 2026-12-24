'use client';

import { useEffect, useRef, useState } from 'react';
import { subscribeToMasterTicker } from '@/lib/motion/ticker';
import { useCompanion } from '../CompanionContext';
import styles from '../DotMatrixConsole.module.scss';

const COLS = 16;
const ROWS = 11;
const CELL = 12;
const CANVAS_W = COLS * CELL;
const CANVAS_H = ROWS * CELL;
const PADDLE_W = 4;
const HI_KEY = 'portfolio_brk_hi';

function makeBricks(): number[] {
  const b = new Array<number>(COLS * 3).fill(1);
  return b;
}

export function BreakoutMode() {
  const { emit } = useCompanion();
  const emitRef = useRef(emit);
  useEffect(() => {
    emitRef.current = emit;
  }, [emit]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'over'>('ready');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);

  const stateRef = useRef({
    phase: 'ready' as 'ready' | 'playing' | 'over',
    paddleX: (COLS - PADDLE_W) / 2,
    ballX: COLS / 2,
    ballY: ROWS - 2.2,
    vx: 0.11,
    vy: -0.14,
    trailX: COLS / 2,
    trailY: ROWS - 2.2,
    bricks: makeBricks(),
    score: 0,
    hi: 0,
    keys: { left: false, right: false },
  });

  useEffect(() => {
    try {
      const saved = Number.parseInt(window.localStorage.getItem(HI_KEY) ?? '0', 10);
      if (Number.isFinite(saved) && saved > 0) {
        stateRef.current.hi = saved;
        window.setTimeout(() => setHighScore(saved), 0);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const resetGame = (autoPlay: boolean) => {
    const s = stateRef.current;
    s.paddleX = (COLS - PADDLE_W) / 2;
    s.ballX = COLS / 2;
    s.ballY = ROWS - 2.2;
    s.trailX = s.ballX;
    s.trailY = s.ballY;
    s.vx = (Math.random() > 0.5 ? 1 : -1) * 0.105;
    s.vy = -0.14;
    s.bricks = makeBricks();
    s.score = 0;
    s.phase = autoPlay ? 'playing' : 'ready';
    setScore(0);
    setPhase(s.phase);
    if (autoPlay) emitRef.current({ type: 'game', action: 'start' });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let visible = true;
    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    io.observe(canvas);

    let stepAccum = 0;

    const draw = () => {
      const s = stateRef.current;
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

      // Draw circular dot-matrix backing grid
      for (let r = 0; r < ROWS; r += 1) {
        for (let c = 0; c < COLS; c += 1) {
          const cx = c * CELL + CELL / 2;
          const cy = r * CELL + CELL / 2;
          let color = '#181818';
          let rad = 3.2;

          if (r < 3 && s.bricks[r * COLS + c] === 1) {
            color = r === 0 ? '#8d8a84' : '#ece9e1';
            rad = 3.8;
          } else if (
            r === ROWS - 1 &&
            c >= Math.round(s.paddleX) &&
            c < Math.round(s.paddleX) + PADDLE_W
          ) {
            color = '#ece9e1';
            rad = 3.9;
          }

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Faint red trail dot
      if (s.phase === 'playing') {
        ctx.fillStyle = 'rgba(255, 43, 36, 0.35)';
        ctx.beginPath();
        ctx.arc(s.trailX * CELL, s.trailY * CELL, 3.0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Red ball dot
      ctx.fillStyle = '#ff2b24';
      ctx.beginPath();
      ctx.arc(s.ballX * CELL, s.ballY * CELL, 4.1, 0, Math.PI * 2);
      ctx.fill();
    };

    const unsubscribe = subscribeToMasterTicker((_t, deltaMs) => {
      if (!visible || document.hidden) return;
      const s = stateRef.current;

      // Keyboard movement
      if (s.keys.left) s.paddleX = Math.max(0, s.paddleX - 0.24);
      if (s.keys.right) s.paddleX = Math.min(COLS - PADDLE_W, s.paddleX + 0.24);

      if (s.phase === 'playing') {
        stepAccum += Math.min(deltaMs, 40);
        if (stepAccum >= 16) {
          stepAccum = 0;
          s.trailX = s.ballX;
          s.trailY = s.ballY;
          s.ballX += s.vx;
          s.ballY += s.vy;

          // Wall collisions
          if (s.ballX < 0.45) {
            s.ballX = 0.45;
            s.vx = Math.abs(s.vx);
          } else if (s.ballX > COLS - 0.45) {
            s.ballX = COLS - 0.45;
            s.vx = -Math.abs(s.vx);
          }
          if (s.ballY < 0.45) {
            s.ballY = 0.45;
            s.vy = Math.abs(s.vy);
          }

          // Brick collision
          const bc = Math.floor(s.ballX);
          const br = Math.floor(s.ballY);
          if (br >= 0 && br < 3 && bc >= 0 && bc < COLS) {
            const idx = br * COLS + bc;
            if (s.bricks[idx] === 1) {
              s.bricks[idx] = 0;
              s.vy = -s.vy;
              s.score += 1;
              setScore(s.score);
              if (s.score > s.hi) {
                const isNewRecord = s.hi > 0;
                s.hi = s.score;
                setHighScore(s.hi);
                if (isNewRecord) emitRef.current({ type: 'game', action: 'highscore' });
                try {
                  window.localStorage.setItem(HI_KEY, String(s.hi));
                } catch {
                  // ignore storage errors
                }
              }
              if (!s.bricks.includes(1)) {
                s.bricks = makeBricks();
                s.vx *= 1.08;
                s.vy *= 1.08;
              }
            }
          }

          // Paddle collision
          if (
            s.vy > 0 &&
            s.ballY >= ROWS - 1.25 &&
            s.ballY <= ROWS - 0.4 &&
            s.ballX >= s.paddleX - 0.35 &&
            s.ballX <= s.paddleX + PADDLE_W + 0.35
          ) {
            const hit = (s.ballX - (s.paddleX + PADDLE_W / 2)) / (PADDLE_W / 2);
            s.vx = Math.max(-0.18, Math.min(0.18, hit * 0.16 + (Math.random() - 0.5) * 0.02));
            s.vy = -Math.abs(s.vy);
            s.ballY = ROWS - 1.26;
          }

          // Bottom miss
          if (s.ballY > ROWS + 0.4) {
            s.phase = 'over';
            setPhase('over');
            emitRef.current({ type: 'game', action: 'gameover' });
          }
        }
      }

      draw();
    });

    return () => {
      unsubscribe();
      io.disconnect();
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const normX = (e.clientX - rect.left) / Math.max(1, rect.width);
    const next = normX * COLS - PADDLE_W / 2;
    stateRef.current.paddleX = Math.max(0, Math.min(COLS - PADDLE_W, next));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stateRef.current.keys.left = true;
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stateRef.current.keys.right = true;
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (stateRef.current.phase !== 'playing') resetGame(true);
    }
  };

  const handleKeyUp = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    if (e.key === 'ArrowLeft') stateRef.current.keys.left = false;
    if (e.key === 'ArrowRight') stateRef.current.keys.right = false;
  };

  return (
    <>
      <div className={styles.screen}>
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          tabIndex={0}
          className={styles.canvas}
          role="application"
          aria-label="Dot-matrix Breakout game. Move pointer or press left and right arrow keys."
          onPointerMove={handlePointerMove}
          onPointerDown={(e) => {
            handlePointerMove(e);
            if (stateRef.current.phase !== 'playing') resetGame(true);
          }}
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUp}
        />
        {phase !== 'playing' && (
          <button
            type="button"
            className={styles.overlayBtn}
            onClick={() => resetGame(true)}
          >
            <span>{phase === 'over' ? 'RETRY' : 'PLAY'}</span>
          </button>
        )}
      </div>

      <div className={styles.footer}>
        <span className={styles.readout}>
          {String(score).padStart(3, '0')} <em>/ HI {String(highScore).padStart(3, '0')}</em>
        </span>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.miniBtn}
            onClick={() => resetGame(true)}
          >
            RST
          </button>
        </div>
      </div>
    </>
  );
}
