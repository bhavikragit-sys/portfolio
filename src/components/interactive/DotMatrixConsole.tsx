'use client';

import { useEffect, useRef, useState } from 'react';
import { subscribeToMasterTicker } from '@/lib/motion/ticker';
import {
  isIstSleepTime,
  PETS,
  PET_TABS,
  type PetId,
  type PetState,
  type SpriteFrame,
} from '@/data/pets';
import { usePortfolioUi } from './ResumeContext';
import styles from './DotMatrixConsole.module.scss';

const COLS = 32;
const ROWS = 24;
const CELL = 6;
const CANVAS_W = COLS * CELL; // 192
const CANVAS_H = ROWS * CELL; // 144
const FLOOR_ROW = 21;
const PET_STORAGE_KEY = 'portfolio_pet_id';
const GRAVITY = 38;
const BOUNCE = 0.56;

const PIXEL_COLORS: Record<string, string> = {
  r: '#ff2b24',
  d: '#a81a15',
  k: '#ff6e68',
  w: '#ece9e1',
};

interface Ball {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  heldByPet: boolean;
  reacted: boolean;
  scanTimer: number;
}

const STATE_LABELS: Record<PetState, string> = {
  idle: 'IDLE',
  walk: 'WALK',
  sit: 'SIT',
  sleep: 'ZZZ',
  chase: 'CHASE',
  fetch: 'FETCH',
  happy: 'HAPPY',
  dizzy: 'DIZZY',
};

export function DotMatrixConsole() {
  const { planeSentCount, emailCopiedCount } = usePortfolioUi();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [petId, setPetId] = useState<PetId>('cat');
  const [displayState, setDisplayState] = useState<PetState>('idle');

  const petIdRef = useRef<PetId>('cat');
  const copyAlertUntilRef = useRef(0);
  const lastPlaneRef = useRef(planeSentCount);
  const lastCopyRef = useRef(emailCopiedCount);
  const actionRef = useRef<{
    handleCanvasClick: (gx: number, gy: number) => void;
    throwBall: (gx?: number, gy?: number) => void;
    petHappy: () => void;
    toggleSleep: () => void;
    clampPetX: () => void;
  } | null>(null);

  // Restore saved pet from localStorage
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(PET_STORAGE_KEY) as PetId | null;
      if (saved && saved in PETS) {
        petIdRef.current = saved;
        window.setTimeout(() => setPetId(saved), 0);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // React to PING.MSG success (happy hop with red twinkle dots for ~3s)
  useEffect(() => {
    if (planeSentCount > lastPlaneRef.current) {
      lastPlaneRef.current = planeSentCount;
      actionRef.current?.petHappy();
      const t = window.setTimeout(() => {
        actionRef.current?.petHappy();
      }, 1500);
      return () => window.clearTimeout(t);
    }
  }, [planeSentCount]);

  // React to email copy with a brief '!' dot looking toward the desk
  useEffect(() => {
    if (emailCopiedCount > lastCopyRef.current) {
      lastCopyRef.current = emailCopiedCount;
      copyAlertUntilRef.current = performance.now() + 2400;
    }
  }, [emailCopiedCount]);

  const selectPet = (id: PetId) => {
    setPetId(id);
    petIdRef.current = id;
    actionRef.current?.clampPetX();
    try {
      window.localStorage.setItem(PET_STORAGE_KEY, id);
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let visible = true;
    let tabVisible = !document.hidden;

    const sim = {
      x: 11,
      facing: 1 as 1 | -1,
      state: (isIstSleepTime() ? 'sleep' : 'idle') as PetState,
      stateTimer: 2.5,
      frameIdx: 0,
      frameAccum: 0,
      stretching: false,
      idleAloneSec: 0,
      wakeUntilSec: 0,
      targetX: 16,
      lastReportedState: '' as PetState | '',
      cursorNx: 0,
      timeSec: 0,
      lastTickSec: -1,
    };

    const ball: Ball = {
      active: false,
      x: 24,
      y: 6,
      vx: 0,
      vy: 0,
      heldByPet: false,
      reacted: false,
      scanTimer: 0,
    };

    const setSimState = (next: PetState, duration: number) => {
      sim.state = next;
      sim.stateTimer = duration;
      sim.frameIdx = 0;
      sim.frameAccum = 0;
      sim.stretching = false;
      if (next !== sim.lastReportedState) {
        sim.lastReportedState = next;
        setDisplayState(next);
      }
    };

    const throwBall = (gx = 24, gy = 5) => {
      const pet = PETS[petIdRef.current];
      if (sim.state === 'sleep') {
        sim.wakeUntilSec = sim.timeSec + 14;
      }
      ball.active = true;
      ball.heldByPet = false;
      ball.reacted = false;
      ball.scanTimer = 0;
      ball.x = Math.max(2, Math.min(COLS - 3, gx));
      ball.y = Math.max(2, Math.min(FLOOR_ROW - 4, gy));
      ball.vx = (ball.x < sim.x + pet.width / 2 ? -1 : 1) * 4.5;
      ball.vy = -8;
      sim.idleAloneSec = 0;
      setSimState('chase', 8);
    };

    const petHappy = () => {
      if (sim.state === 'sleep') {
        sim.wakeUntilSec = sim.timeSec + 10;
      }
      sim.idleAloneSec = 0;
      setSimState('happy', 1.8);
    };

    const toggleSleep = () => {
      ball.active = false;
      ball.scanTimer = 0;
      if (sim.state === 'sleep') {
        sim.wakeUntilSec = sim.timeSec + 15;
        setSimState('idle', 2.4);
      } else {
        setSimState('sleep', 999);
      }
    };

    const handleCanvasClick = (gx: number, gy: number) => {
      const pet = PETS[petIdRef.current];
      const onPet =
        gx >= sim.x - 1 &&
        gx <= sim.x + pet.width + 1 &&
        gy >= FLOOR_ROW - pet.height - 1.5 &&
        gy <= FLOOR_ROW + 0.5;
      if (onPet) {
        petHappy();
      } else {
        throwBall(gx, gy);
      }
    };

    const clampPetX = () => {
      const pet = PETS[petIdRef.current];
      sim.x = Math.max(0, Math.min(COLS - pet.width, sim.x));
    };

    actionRef.current = { handleCanvasClick, throwBall, petHappy, toggleSleep, clampPetX };

    const onGlobalPointerMove = (e: PointerEvent) => {
      sim.cursorNx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    };

    let lastScrollY = window.scrollY;
    let lastScrollTs = performance.now();
    const onScroll = () => {
      if (calm) return;
      const now = performance.now();
      const dy = Math.abs(window.scrollY - lastScrollY);
      const dt = Math.max(16, now - lastScrollTs);
      const speed = (dy / dt) * 1000;
      lastScrollY = window.scrollY;
      lastScrollTs = now;
      if (speed > 2600 && sim.state !== 'sleep' && sim.state !== 'dizzy') {
        setSimState('dizzy', 1.9);
      }
    };

    const onVisChange = () => {
      tabVisible = !document.hidden;
    };

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    io.observe(canvas);

    window.addEventListener('pointermove', onGlobalPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisChange);

    const drawDot = (c: number, r: number, color: string, rad = 2.15) => {
      if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(c * CELL + CELL / 2, r * CELL + CELL / 2, rad, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawSprite = (
      frame: SpriteFrame | undefined,
      startX: number,
      startY: number,
      facing: 1 | -1
    ) => {
      if (!frame || frame.length === 0) return;
      const h = frame.length;
      const w = frame[0]?.length ?? 0;
      for (let r = 0; r < h; r += 1) {
        const rowStr = frame[r];
        if (!rowStr) continue;
        for (let c = 0; c < w; c += 1) {
          const ch = rowStr[c] ?? '.';
          if (ch === '.') continue;
          const drawCol = facing === 1 ? startX + c : startX + (w - 1 - c);
          drawDot(drawCol, startY + r, PIXEL_COLORS[ch] ?? '#ff2b24', 2.15);
        }
      }
    };

    const renderFrame = () => {
      const pet = PETS[petIdRef.current];
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

      // 1. Dotted floor line fading softly at both ends (transparent background everywhere else)
      for (let c = 0; c < COLS; c += 1) {
        const edgeDist = Math.min(c, COLS - 1 - c) / 7;
        const alpha = Math.max(0.06, Math.min(0.46, edgeDist * 0.46));
        drawDot(c, FLOOR_ROW, `rgba(236, 233, 225, ${alpha.toFixed(3)})`, 1.45);
      }

      // 2. Choose active sprite frame
      let list: readonly SpriteFrame[] | undefined;
      if (sim.state === 'idle' && sim.stretching && pet.frames.stretch) {
        list = pet.frames.stretch;
      } else {
        list = pet.frames[sim.state];
      }
      if (!list || list.length === 0) return;
      const frame = list[sim.frameIdx % list.length];
      if (!frame) return;
      const drawX = Math.round(sim.x);

      let bobY = 0;
      if (!calm) {
        if (sim.state === 'happy' && sim.frameIdx % 2 === 0) bobY = -1;
        else if (pet.hopWalk && (sim.state === 'walk' || sim.state === 'chase' || sim.state === 'fetch') && sim.frameIdx % 2 === 0) bobY = -1;
        else if (pet.gallopChase && sim.state === 'chase' && sim.frameIdx % 2 === 0) bobY = -1;
      }
      const drawY = FLOOR_ROW - pet.height + bobY;

      drawSprite(frame, drawX, drawY, sim.facing);

      // 3. Ambient micro-details for sleep / happy / dizzy / robot scan
      if (sim.state === 'sleep') {
        if (pet.sleepBlink) {
          // Robot powers down with a blinking red standby LED on top
          const blink = Math.floor(sim.timeSec * 2.2) % 2 === 0;
          if (blink) {
            const ledX = sim.facing === 1 ? drawX + 4 : drawX + (pet.width - 5);
            drawDot(ledX, drawY + 2, '#ff2b24', 2.0);
          }
        } else {
          const zPhase = Math.floor(sim.timeSec * 1.4) % 3;
          drawDot(drawX + pet.width - 1 + zPhase, drawY + 1 - zPhase, '#8d8a84', 1.45);
          if (zPhase > 0) {
            drawDot(drawX + pet.width - 2 + zPhase, drawY + 3 - zPhase, '#ece9e1', 1.25);
          }
        }
      } else if (sim.state === 'happy') {
        const cx = drawX + Math.floor(pet.width / 2);
        const top = drawY - 2;
        const twinkle = Math.floor(sim.timeSec * 6) % 2;
        drawDot(cx - 1, top - twinkle, '#ff2b24', 1.65);
        drawDot(cx + 1, top - (1 - twinkle), '#ff6e68', 1.55);
      } else if (sim.state === 'dizzy') {
        const cx = drawX + Math.floor(pet.width / 2);
        const orbit = Math.floor(sim.timeSec * 7) % 4;
        const offsets: [number, number][] = [
          [-2, -2],
          [0, -3],
          [2, -2],
          [0, -1],
        ];
        const [ox, oy] = offsets[orbit]!;
        drawDot(cx + ox, drawY + oy, '#ece9e1', 1.65);
        const [ox2, oy2] = offsets[(orbit + 2) % 4]!;
        drawDot(cx + ox2, drawY + oy2, '#ff2b24', 1.5);
      }

      // Robot scan beam right before collecting the ball
      if (ball.active && ball.scanTimer > 0) {
        const bx = Math.round(ball.x);
        const eyeX = sim.facing === 1 ? drawX + pet.width - 2 : drawX + 1;
        const eyeY = drawY + 3;
        const stepDir = bx >= eyeX ? 1 : -1;
        for (let c = eyeX + stepDir; stepDir > 0 ? c < bx : c > bx; c += stepDir) {
          drawDot(c, eyeY, 'rgba(236, 233, 225, 0.55)', 1.25);
        }
      } else if (copyAlertUntilRef.current > performance.now()) {
        // Tiny pixel '!' cue turning toward the desk when email is copied
        sim.facing = 1;
        const ax = drawX + pet.width + 1;
        drawDot(ax, drawY - 4, '#ff2b24', 1.8);
        drawDot(ax, drawY - 3, '#ff2b24', 1.8);
        drawDot(ax, drawY - 1, '#ece9e1', 1.65);
      }

      // 4. Ball
      if (ball.active) {
        const bx = Math.round(ball.x);
        const by = ball.heldByPet ? FLOOR_ROW - 2 : Math.round(ball.y);
        drawDot(bx, by, '#ece9e1', 2.25);
      }
    };

    const unsubscribe = subscribeToMasterTicker((timeSec) => {
      if (!visible || !tabVisible) {
        sim.lastTickSec = timeSec;
        return;
      }

      const dt =
        sim.lastTickSec < 0 ? 0.016 : Math.min(0.05, Math.max(0.001, timeSec - sim.lastTickSec));
      sim.lastTickSec = timeSec;
      sim.timeSec = timeSec;

      const pet = PETS[petIdRef.current];

      if (calm) {
        renderFrame();
        return;
      }

      // Auto-sleep window (11 pm – 7 am Asia/Kolkata) when not woken briefly
      if (
        isIstSleepTime() &&
        sim.state !== 'sleep' &&
        sim.state !== 'chase' &&
        sim.state !== 'fetch' &&
        sim.timeSec > sim.wakeUntilSec
      ) {
        setSimState('sleep', 999);
      }

      // Ball physics
      if (ball.active && !ball.heldByPet) {
        ball.vy += GRAVITY * dt;
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;

        if (ball.x < 1) {
          ball.x = 1;
          ball.vx = Math.abs(ball.vx) * 0.72;
        } else if (ball.x > COLS - 2) {
          ball.x = COLS - 2;
          ball.vx = -Math.abs(ball.vx) * 0.72;
        }

        if (ball.y >= FLOOR_ROW - 1) {
          ball.y = FLOOR_ROW - 1;
          if (Math.abs(ball.vy) > 3.5) {
            ball.vy = -Math.abs(ball.vy) * BOUNCE;
            ball.vx *= 0.86;
          } else {
            ball.vy = 0;
            ball.vx *= 0.82;
          }
        }
      }

      // Sprite frame advance
      const interval = pet.frameInterval[sim.state];
      sim.frameAccum += dt;
      if (sim.frameAccum >= interval) {
        sim.frameAccum -= interval;
        sim.frameIdx += 1;
      }

      sim.stateTimer -= dt;
      sim.idleAloneSec += dt;

      if (sim.state === 'walk') {
        const diff = sim.targetX - sim.x;
        if (Math.abs(diff) < 0.35 || sim.stateTimer <= 0) {
          setSimState('idle', 2.0 + Math.random() * 2.2);
          sim.stretching = Boolean(pet.frames.stretch) && Math.random() < 0.35;
        } else {
          sim.facing = diff > 0 ? 1 : -1;
          sim.x = Math.max(0, Math.min(COLS - pet.width, sim.x + sim.facing * pet.walkSpeed * dt));
        }
      } else if (sim.state === 'chase') {
        if (!ball.active) {
          setSimState('idle', 2);
        } else if (ball.scanTimer > 0) {
          // Robot pauses briefly while scanning the ball
          ball.scanTimer -= dt;
          if (ball.scanTimer <= 0) {
            ball.heldByPet = true;
            sim.targetX = Math.max(2, Math.min(COLS - pet.width - 2, (COLS - pet.width) / 2));
            setSimState('fetch', 4);
          }
        } else {
          const petCenter = sim.x + pet.width / 2;
          const diff = ball.x - petCenter;
          const reach = pet.ballReaction === 'scan' ? 4.5 : 2.3;
          if (Math.abs(diff) < reach && ball.y > FLOOR_ROW - 4) {
            if (!ball.reacted) {
              ball.reacted = true;
              if (pet.ballReaction === 'bat') {
                // Cat bats the ball upward/sideways playfully
                ball.vy = -12;
                ball.vx = (sim.facing === 1 ? -1 : 1) * (4.5 + Math.random() * 2.5);
              } else if (pet.ballReaction === 'nudge') {
                // Bunny nudges the ball gently with its nose
                ball.vy = -6;
                ball.vx = sim.facing * 5.2;
              } else if (pet.ballReaction === 'kick') {
                // Horse kicks the ball strongly across the floor
                ball.vy = -14;
                ball.vx = (sim.facing === 1 ? -1 : 1) * 9.5;
              } else if (pet.ballReaction === 'scan') {
                // Robot scans the ball before collecting
                ball.scanTimer = 0.65;
                ball.vx = 0;
              }
            } else {
              ball.heldByPet = true;
              sim.targetX = Math.max(2, Math.min(COLS - pet.width - 2, (COLS - pet.width) / 2));
              setSimState('fetch', 4);
            }
          } else {
            sim.facing = diff >= 0 ? 1 : -1;
            sim.x = Math.max(
              0,
              Math.min(COLS - pet.width, sim.x + sim.facing * pet.chaseSpeed * dt)
            );
          }
        }
      } else if (sim.state === 'fetch') {
        const diff = sim.targetX - sim.x;
        if (Math.abs(diff) < 0.6 || sim.stateTimer <= 0) {
          ball.heldByPet = false;
          ball.active = false;
          setSimState('happy', 1.6);
        } else {
          sim.facing = diff > 0 ? 1 : -1;
          sim.x = Math.max(
            0,
            Math.min(COLS - pet.width, sim.x + sim.facing * pet.walkSpeed * 1.4 * dt)
          );
          ball.x = sim.facing === 1 ? sim.x + pet.width : sim.x - 1;
        }
      } else if (sim.state === 'sit') {
        const petCenterNorm = ((sim.x + pet.width / 2) / COLS) * 2 - 1;
        if (Math.abs(sim.cursorNx - petCenterNorm) > 0.25) {
          sim.facing = sim.cursorNx > petCenterNorm ? 1 : -1;
        }
        if (sim.stateTimer <= 0) {
          sim.targetX = Math.random() * (COLS - pet.width);
          setSimState('walk', 2.8 + Math.random() * 2.2);
        }
      } else if (sim.state === 'happy' || sim.state === 'dizzy') {
        if (sim.stateTimer <= 0) {
          setSimState('idle', 2.2 + Math.random() * 1.8);
        }
      } else if (sim.state === 'idle') {
        if (sim.stateTimer <= 0) {
          if (sim.idleAloneSec > 7 && Math.random() < 0.48) {
            setSimState('sit', 4.0 + Math.random() * 3.0);
          } else {
            sim.targetX = Math.random() * (COLS - pet.width);
            setSimState('walk', 2.8 + Math.random() * 2.6);
          }
        }
      }

      renderFrame();
    });

    return () => {
      unsubscribe();
      io.disconnect();
      window.removeEventListener('pointermove', onGlobalPointerMove);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, []);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const gx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * COLS;
    const gy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * ROWS;
    actionRef.current?.handleCanvasClick(gx, gy);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      actionRef.current?.throwBall(6 + Math.random() * (COLS - 12), 4);
    } else if (e.key === 'p' || e.key === 'P') {
      actionRef.current?.petHappy();
    } else if (e.key === 'z' || e.key === 'Z') {
      actionRef.current?.toggleSleep();
    }
  };

  return (
    <div
      id="dot-console"
      className={styles.console}
      aria-label="Interactive dot-matrix pet"
      data-intro="console"
    >
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        tabIndex={0}
        role="application"
        aria-label="Pet canvas. Click the pet to pet it, click empty space to throw a ball. Keyboard: Enter or Space throws ball, P pets, Z naps."
        className={`${styles.canvas} pet-canvas`}
        onPointerDown={handleCanvasPointerDown}
        onKeyDown={handleKeyDown}
      />

      <div className={styles.linksRow}>
        <div className={styles.tabs} role="tablist" aria-label="Choose pet">
          {PET_TABS.map((tab) => {
            const active = petId === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                title={tab.title}
                className={`${styles.tab} ${active ? styles.tabActive : ''}`}
                onClick={() => selectPet(tab.id)}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <span className={styles.status} aria-live="polite">
          {STATE_LABELS[displayState]}
        </span>
      </div>
    </div>
  );
}
