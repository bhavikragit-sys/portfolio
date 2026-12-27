'use client';

import { useEffect, useRef, useState } from 'react';
import { subscribeToMasterTicker } from '@/lib/motion/ticker';
import {
  EMOTE_SPRITES,
  isIstSleepTime,
  PETS,
  PET_TABS,
  PIXEL_COLORS,
  getPetColor,
  type EmoteId,
  type PetId,
  type PetState,
  type SpriteFrame,
} from '@/data/pets';
import { usePortfolioUi } from './ResumeContext';
import styles from './DotMatrixConsole.module.scss';

const COLS = 40;
const ROWS = 28;
const CELL = 5;
const CANVAS_W = COLS * CELL; // 200
const CANVAS_H = ROWS * CELL; // 140
const FLOOR_ROW = 25;
const PET_STORAGE_KEY = 'portfolio_pet_id';
const GRAVITY = 38;
const BOUNCE = 0.56;
const CHASE_DEADZONE = 2.8; // ~14px horizontal deadzone prevents left/right flicker
const TURN_COOLDOWN_SEC = 0.25; // ~250ms minimum between facing flips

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
  startled: 'WAIT',
  dangle: 'HOLD',
};

export function DotMatrixConsole() {
  const { planeSentCount, emailCopiedCount, selectedProjectSlug, paletteOpen } =
    usePortfolioUi();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [petId, setPetId] = useState<PetId>('cat');
  const [displayState, setDisplayState] = useState<PetState>('idle');

  const petIdRef = useRef<PetId>('cat');
  const copyAlertUntilRef = useRef(0);
  const lastPlaneRef = useRef(planeSentCount);
  const lastCopyRef = useRef(emailCopiedCount);
  const clickTimesRef = useRef<number[]>([]);
  const draggingPetRef = useRef(false);
  const dragStartRef = useRef<{ gx: number; moved: boolean }>({ gx: 0, moved: false });
  const actionRef = useRef<{
    handleCanvasClick: (gx: number, gy: number) => void;
    throwBall: (gx?: number, gy?: number) => void;
    petHappy: () => void;
    petAnnoyed: () => void;
    petStartle: () => void;
    toggleSleep: () => void;
    clampPetX: () => void;
    isOnPet: (gx: number, gy: number) => boolean;
    setDangle: (on: boolean, gx?: number) => void;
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

  // BOT does a quick attentive alert/scan frame when a modal or palette opens
  useEffect(() => {
    if (petIdRef.current === 'bot' && (selectedProjectSlug || paletteOpen)) {
      actionRef.current?.petStartle();
    }
  }, [selectedProjectSlug, paletteOpen]);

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

    const throwBall = (gx = 28, gy = 6) => {
      const pet = PETS[petIdRef.current];
      if (sim.state === 'sleep') {
        sim.wakeUntilSec = sim.timeSec + 14;
      }
      // Single active ball clamped inside the rail
      ball.active = true;
      ball.heldByPet = false;
      ball.reacted = false;
      ball.scanTimer = 0;
      ball.x = Math.max(2, Math.min(COLS - 3, gx));
      ball.y = Math.max(2, Math.min(FLOOR_ROW - 4, gy));
      ball.vx = (ball.x < sim.x + pet.width / 2 ? -1 : 1) * 4.5;
      ball.vy = -8;
      sim.idleAloneSec = 0;
      // Flash brief '!' alert when a ball drops
      copyAlertUntilRef.current = performance.now() + 700;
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

    const petAnnoyed = () => {
      if (sim.state === 'sleep') sim.wakeUntilSec = sim.timeSec + 18;
      setSimState('dizzy', 1.45);
    };

    const petStartle = () => {
      if (sim.state === 'sleep' || sim.state === 'dangle') return;
      setSimState('startled', 0.9);
    };

    const isOnPet = (gx: number, gy: number) => {
      const pet = PETS[petIdRef.current];
      return (
        gx >= sim.x - 1.5 &&
        gx <= sim.x + pet.width + 1.5 &&
        gy >= FLOOR_ROW - pet.height - 2 &&
        gy <= FLOOR_ROW + 1
      );
    };

    const setDangle = (on: boolean, gx?: number) => {
      const pet = PETS[petIdRef.current];
      if (on) {
        if (typeof gx === 'number') {
          sim.x = Math.max(0, Math.min(COLS - pet.width, gx - pet.width / 2));
        }
        if (sim.state !== 'dangle') {
          setSimState('dangle', 999);
        }
      } else if (sim.state === 'dangle') {
        setSimState('idle', 2.0);
      }
    };

    const handleCanvasClick = (gx: number, gy: number) => {
      if (isOnPet(gx, gy)) {
        const now = performance.now();
        const recent = clickTimesRef.current.filter((t) => now - t < 650);
        recent.push(now);
        clickTimesRef.current = recent;
        if (recent.length >= 3) {
          clickTimesRef.current = [];
          petAnnoyed();
        } else {
          petHappy();
        }
      } else {
        throwBall(gx, gy);
      }
    };

    const clampPetX = () => {
      const pet = PETS[petIdRef.current];
      sim.x = Math.max(0, Math.min(COLS - pet.width, sim.x));
    };

    actionRef.current = {
      handleCanvasClick,
      throwBall,
      petHappy,
      petAnnoyed,
      petStartle,
      toggleSleep,
      clampPetX,
      isOnPet,
      setDangle,
    };

    let lastCursorX = 0;
    let lastCursorTs = performance.now();
    const onGlobalPointerMove = (e: PointerEvent) => {
      sim.cursorNx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      // BUN startles ('!') and hops away briefly on fast cursor approach
      const now = performance.now();
      const speed =
        (Math.abs(e.clientX - lastCursorX) / Math.max(16, now - lastCursorTs)) *
        1000;
      lastCursorX = e.clientX;
      lastCursorTs = now;
      if (
        !calm &&
        petIdRef.current === 'bun' &&
        speed > 1800 &&
        sim.state === 'idle' &&
        e.clientX < 360
      ) {
        const pet = PETS.bun;
        sim.facing = sim.x > COLS / 2 ? -1 : 1;
        sim.targetX = Math.max(0, Math.min(COLS - pet.width, sim.x + sim.facing * 8));
        setSimState('startled', 0.55);
      }
    };

    let lastTurnSec = -1;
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
          drawDot(drawCol, startY + r, getPetColor(petIdRef.current, ch), 2.15);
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

      // Measure actual non-empty vertical bounds so every pet's feet rest flush on the floor line
      let firstSolidRow = 0;
      let lastSolidRow = frame.length - 1;
      for (let r = 0; r < frame.length; r += 1) {
        if (/[a-z]/i.test(frame[r] ?? '')) {
          firstSolidRow = r;
          break;
        }
      }
      for (let r = frame.length - 1; r >= 0; r -= 1) {
        if (/[a-z]/i.test(frame[r] ?? '')) {
          lastSolidRow = r;
          break;
        }
      }

      const frameW = frame[0]?.length ?? pet.width;
      const drawX = Math.round(sim.x + (pet.width - frameW) / 2);

      let bobY = 0;
      if (!calm) {
        if (sim.state === 'happy' && sim.frameIdx % 2 === 0) bobY = -1;
        else if (sim.state === 'dangle') bobY = -4;
        else if (sim.state === 'startled') bobY = -1;
        else if (pet.hopWalk && (sim.state === 'walk' || sim.state === 'chase' || sim.state === 'fetch') && sim.frameIdx % 2 === 0) bobY = -1;
      }
      const drawY = FLOOR_ROW - 1 - lastSolidRow + bobY;
      const headY = drawY + firstSolidRow;

      drawSprite(frame, drawX, drawY, sim.facing);

      const drawEmote = (id: EmoteId, ex: number, ey: number, size = 1.4) => {
        const em = EMOTE_SPRITES[id];
        for (let r = 0; r < em.length; r += 1) {
          const row = em[r]!;
          for (let c = 0; c < row.length; c += 1) {
            const ch = row[c] ?? '.';
            if (ch === '.') continue;
            drawDot(ex + c * 0.65, ey + r * 0.65, PIXEL_COLORS[ch] ?? '#ff2b24', size);
          }
        }
      };

      // 3. Crisp 1-2px micro-emote particles above the pet (!, ?, heart, z, sparks)
      if (sim.state === 'sleep') {
        if (pet.sleepBlink) {
          const blink = Math.floor(sim.timeSec * 2.2) % 2 === 0;
          if (blink) {
            const ledX = sim.facing === 1 ? drawX + 4 : drawX + (frameW - 5);
            drawDot(ledX, headY + 2, '#ff2b24', 2.0);
          }
        } else {
          const zPhase = Math.floor(sim.timeSec * 1.3) % 3;
          drawEmote('zzz', drawX + frameW - 1 + zPhase * 0.8, headY - 1 - zPhase * 0.8, 1.15);
        }
      } else if (sim.state === 'happy') {
        const lift = Math.floor(sim.timeSec * 4) % 2;
        drawEmote('heart', drawX + frameW / 2 - 1.5, headY - 4 - lift * 0.7, 1.25);
      } else if (sim.state === 'dizzy') {
        const jitter = Math.floor(sim.timeSec * 8) % 2;
        drawEmote('spark', drawX + frameW / 2 - 1 + jitter * 0.8, headY - 4, 1.25);
      } else if (sim.state === 'startled') {
        drawEmote('alert', drawX + frameW / 2 - 0.5, headY - 5, 1.3);
      } else if (sim.state === 'dangle') {
        drawEmote('question', drawX + frameW + 0.5, headY - 2, 1.1);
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
        sim.facing = 1;
        drawEmote('alert', drawX + pet.width + 0.5, drawY - 4, 1.3);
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

      // Clamp ball cleanly inside the rail
      if (ball.active && !ball.heldByPet) {
        ball.x = Math.max(2, Math.min(COLS - 3, ball.x));
      }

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
          const maxPetX = Math.max(0, COLS - pet.width);
          const petCenter = sim.x + pet.width / 2;
          const diff = ball.x - petCenter;
          const clampedTargetX = Math.max(
            0,
            Math.min(maxPetX, ball.x - pet.width / 2)
          );
          const atEdgeOnBallSide =
            (sim.x <= 0.6 && ball.x <= petCenter) ||
            (sim.x >= maxPetX - 0.6 && ball.x >= petCenter);
          const reach = pet.ballReaction === 'scan' ? 4.8 : CHASE_DEADZONE;
          const reachedBall =
            Math.abs(diff) <= reach ||
            Math.abs(clampedTargetX - sim.x) <= 0.8 ||
            atEdgeOnBallSide;

          if (reachedBall && ball.y > FLOOR_ROW - 6) {
            // Reached ball (or clamped rail boundary on ball's side): stop chasing immediately
            if (!ball.reacted && !atEdgeOnBallSide) {
              ball.reacted = true;
              if (pet.ballReaction === 'bat') {
                ball.vy = -10;
                ball.vx = (sim.facing === 1 ? -1 : 1) * 4.2;
              } else if (pet.ballReaction === 'nudge') {
                ball.vy = -5.5;
                ball.vx = sim.facing * 4.5;
              } else if (pet.ballReaction === 'scan') {
                ball.scanTimer = 0.65;
                ball.vx = 0;
              }
            } else {
              // Caught cleanly — transition directly to happy/idle without running into the wall
              ball.active = false;
              ball.heldByPet = false;
              ball.reacted = false;
              setSimState('happy', 1.5);
            }
          } else {
            // Turn cooldown prevents rapid left/right mirroring when ball lands overhead
            const desiredFacing: 1 | -1 = diff >= 0 ? 1 : -1;
            if (
              desiredFacing !== sim.facing &&
              Math.abs(diff) > CHASE_DEADZONE &&
              sim.timeSec - lastTurnSec >= TURN_COOLDOWN_SEC
            ) {
              sim.facing = desiredFacing;
              lastTurnSec = sim.timeSec;
            }
            if (Math.abs(clampedTargetX - sim.x) > 0.8) {
              sim.x = Math.max(
                0,
                Math.min(maxPetX, sim.x + sim.facing * pet.chaseSpeed * dt)
              );
            }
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
      } else if (sim.state === 'happy' || sim.state === 'dizzy' || sim.state === 'startled') {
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

  const toGrid = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { gx: 0, gy: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      gx: ((e.clientX - rect.left) / Math.max(1, rect.width)) * COLS,
      gy: ((e.clientY - rect.top) / Math.max(1, rect.height)) * ROWS,
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { gx, gy } = toGrid(e);
    if (actionRef.current?.isOnPet(gx, gy)) {
      draggingPetRef.current = true;
      dragStartRef.current = { gx, moved: false };
      document.body.style.userSelect = 'none';
      e.currentTarget.setPointerCapture?.(e.pointerId);
      return;
    }
    actionRef.current?.handleCanvasClick(gx, gy);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingPetRef.current) return;
    const { gx } = toGrid(e);
    if (Math.abs(gx - dragStartRef.current.gx) > 1.2) {
      dragStartRef.current.moved = true;
    }
    if (dragStartRef.current.moved) {
      actionRef.current?.setDangle(true, gx);
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingPetRef.current) return;
    draggingPetRef.current = false;
    document.body.style.userSelect = '';
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    const { gx, gy } = toGrid(e);
    if (dragStartRef.current.moved) {
      actionRef.current?.setDangle(false);
    } else {
      actionRef.current?.handleCanvasClick(gx, gy);
    }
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
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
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
