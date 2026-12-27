'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { PETS, getPetColor } from '@/data/pets';

export type SendPhase = 'idle' | 'pending' | 'flying' | 'delivered' | 'failed';

interface ContactSendContextValue {
  deskRef: React.RefObject<HTMLDivElement | null>;
  planeNoteRef: React.RefObject<HTMLDivElement | null>;
  submitBtnRef: React.RefObject<HTMLButtonElement | null>;
  phase: SendPhase;
  cardVisible: boolean;
  stampVisible: boolean;
  deskShakeKey: number;
  cardUnfoldKey: number;
  stampSlamKey: number;
  startPending: () => void;
  triggerSuccess: (onDelivered?: () => void) => void;
  triggerFailure: () => void;
  resetSendState: () => void;
}

const ContactSendContext = createContext<ContactSendContextValue | null>(null);

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function ContactSendProvider({ children }: { children: ReactNode }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const deskRef = useRef<HTMLDivElement>(null);
  const planeNoteRef = useRef<HTMLDivElement>(null);
  const submitBtnRef = useRef<HTMLButtonElement>(null);
  const planeElRef = useRef<HTMLDivElement>(null);
  const botElRef = useRef<HTMLDivElement>(null);

  const [phase, setPhase] = useState<SendPhase>('idle');
  const [cardVisible, setCardVisible] = useState(false);
  const [stampVisible, setStampVisible] = useState(false);
  const [deskShakeKey, setDeskShakeKey] = useState(0);
  const [cardUnfoldKey, setCardUnfoldKey] = useState(0);
  const [stampSlamKey, setStampSlamKey] = useState(0);
  const [botFrameIdx, setBotFrameIdx] = useState(0);

  const timersRef = useRef<number[]>([]);
  const intervalsRef = useRef<number[]>([]);
  const animsRef = useRef<Animation[]>([]);
  const loopAnimRef = useRef<Animation | null>(null);
  const originRef = useRef<{ x: number; y: number }>({ x: 120, y: 500 });
  const mountedRef = useRef(true);

  const clearScheduled = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    intervalsRef.current.forEach((id) => window.clearInterval(id));
    intervalsRef.current = [];
    animsRef.current.forEach((a) => {
      try {
        a.cancel();
      } catch {
        // ignore
      }
    });
    animsRef.current = [];
    if (loopAnimRef.current) {
      try {
        loopAnimRef.current.cancel();
      } catch {
        // ignore
      }
      loopAnimRef.current = null;
    }
  }, []);

  const hideActors = useCallback(() => {
    if (planeElRef.current) planeElRef.current.style.display = 'none';
    if (botElRef.current) botElRef.current.style.display = 'none';
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearScheduled();
      hideActors();
    };
  }, [clearScheduled, hideActors]);

  const rel = useCallback((el: HTMLElement | null) => {
    const stage = stageRef.current;
    if (!el || !stage) return { x: 0, y: 0, w: 0, h: 0 };
    const a = el.getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    return {
      x: a.left - s.left,
      y: a.top - s.top,
      w: a.width,
      h: a.height,
    };
  }, []);

  const spawnTrailDot = useCallback(() => {
    const stage = stageRef.current;
    const plane = planeElRef.current;
    if (!stage || !plane || plane.style.display === 'none') return;
    const p = rel(plane);
    const dot = document.createElement('span');
    dot.style.position = 'absolute';
    dot.style.left = '0';
    dot.style.top = '0';
    dot.style.width = '4px';
    dot.style.height = '4px';
    dot.style.background = '#ece9e1';
    dot.style.pointerEvents = 'none';
    dot.style.zIndex = '44';
    dot.style.opacity = '0.78';
    dot.style.transform = `translate3d(${Math.round(p.x + p.w / 2)}px, ${Math.round(
      p.y + p.h / 2
    )}px, 0)`;
    stage.appendChild(dot);
    const tid = window.setTimeout(() => {
      dot.remove();
    }, 680);
    timersRef.current.push(tid);
  }, [rel]);

  const runAnim = useCallback(
    (el: HTMLElement, frames: Keyframe[], ms: number, easing = 'ease-in-out') => {
      const anim = el.animate(frames, { duration: ms, easing, fill: 'forwards' });
      animsRef.current.push(anim);
      return anim.finished
        .then(() => {
          try {
            anim.commitStyles();
            anim.cancel();
          } catch {
            // ignore
          }
        })
        .catch(() => {});
    },
    []
  );

  const startPending = useCallback(() => {
    clearScheduled();
    setPhase('pending');
    setStampVisible(false);

    if (prefersReducedMotion()) return;
    const plane = planeElRef.current;
    const btn = submitBtnRef.current;
    if (!plane || !btn) return;

    const b = rel(btn);
    const sx = b.x + b.w / 2;
    const sy = b.y - 12;
    originRef.current = { x: sx, y: sy };

    plane.style.display = 'block';
    const at = (x: number, y: number, extra = '') => ({
      transform: `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0) ${extra}`,
    });

    void runAnim(
      plane,
      [at(sx, sy, 'scale(0)'), at(sx, sy - 38, 'scale(1.15) rotate(-55deg)')],
      280,
      'ease-out'
    ).then(() => {
      if (!mountedRef.current || !planeElRef.current) return;
      // Smooth continuous loop while the real request is pending
      const loop = planeElRef.current.animate(
        [
          at(sx, sy - 38, 'rotate(-55deg)'),
          at(sx + 46, sy - 82, 'rotate(0deg)'),
          at(sx + 84, sy - 38, 'rotate(90deg)'),
          at(sx + 38, sy + 2, 'rotate(180deg)'),
          at(sx, sy - 38, 'rotate(270deg)'),
        ],
        { duration: 920, iterations: Infinity, easing: 'linear' }
      );
      loopAnimRef.current = loop;
    });
  }, [clearScheduled, rel, runAnim]);

  const triggerFailure = useCallback(() => {
    if (loopAnimRef.current) {
      try {
        loopAnimRef.current.cancel();
      } catch {
        // ignore
      }
      loopAnimRef.current = null;
    }

    if (prefersReducedMotion()) {
      hideActors();
      setPhase('failed');
      return;
    }

    const plane = planeElRef.current;
    if (!plane) {
      setPhase('failed');
      return;
    }

    const { x: sx, y: sy } = originRef.current;
    const at = (x: number, y: number, extra = '') => ({
      transform: `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0) ${extra}`,
    });

    void runAnim(
      plane,
      [at(sx, sy - 38, 'rotate(-90deg) scale(1)'), at(sx, sy, 'rotate(90deg) scale(0)')],
      420,
      'ease-in'
    ).then(() => {
      if (!mountedRef.current) return;
      hideActors();
      setPhase('failed');
    });
  }, [hideActors, runAnim]);

  const triggerSuccess = useCallback(
    (onDelivered?: () => void) => {
      if (loopAnimRef.current) {
        try {
          loopAnimRef.current.cancel();
        } catch {
          // ignore
        }
        loopAnimRef.current = null;
      }

      if (prefersReducedMotion()) {
        hideActors();
        setCardVisible(true);
        setStampVisible(true);
        setPhase('delivered');
        onDelivered?.();
        return;
      }

      const desk = deskRef.current;
      const plane = planeElRef.current;
      const bot = botElRef.current;
      if (!desk || !plane || !bot) {
        setCardVisible(true);
        setStampVisible(true);
        setPhase('delivered');
        onDelivered?.();
        return;
      }

      setPhase('flying');
      desk.scrollIntoView({ behavior: 'smooth', block: 'center' });

      const sequence = async () => {
        const d = rel(desk);
        const { x: sx, y: sy } = originRef.current;
        const catchX = d.x + d.w * 0.5;
        const catchY = d.y + d.h * 0.34;
        const floorY = d.y + Math.min(d.h * 0.58, d.h - 70);
        const at = (x: number, y: number, extra = '') => ({
          transform: `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0) ${extra}`,
        });

        plane.style.display = 'block';
        bot.style.display = 'block';
        bot.style.transform = `translate3d(${Math.round(d.x - 64)}px, ${Math.round(floorY)}px, 0)`;

        const frameTimer = window.setInterval(() => {
          setBotFrameIdx((i) => (i + 1) % 2);
        }, 140);
        intervalsRef.current.push(frameTimer);

        const trailTimer = window.setInterval(spawnTrailDot, 68);
        intervalsRef.current.push(trailTimer);

        // Plane flies to desk while BOT runs in from the left edge
        const runBot = runAnim(
          bot,
          [at(d.x - 16, floorY), at(catchX - 24, floorY)],
          860,
          'steps(10)'
        );
        const flyPlane = runAnim(
          plane,
          [
            at(sx, sy - 38, 'rotate(-90deg)'),
            at(d.x + d.w * 0.82, catchY + 60, 'rotate(-115deg)'),
            at(d.x + d.w * 0.68, catchY - 62, 'rotate(-200deg)'),
            at(catchX - 8, catchY, 'rotate(-230deg)'),
          ],
          920,
          'ease-in-out'
        );

        await Promise.all([runBot, flyPlane]);
        window.clearInterval(trailTimer);
        if (!mountedRef.current) return;

        // BOT jumps up and intercepts the plane
        await Promise.all([
          runAnim(
            bot,
            [at(catchX - 24, floorY), at(catchX - 24, catchY - 12, 'scale(0.94, 1.16)')],
            210,
            'ease-out'
          ),
          runAnim(
            plane,
            [at(catchX - 8, catchY, 'rotate(-230deg)'), at(catchX - 18, catchY - 4, 'rotate(-18deg) scale(0.96)')],
            210,
            'ease-out'
          ),
        ]);
        if (!mountedRef.current) return;

        // Crisp ~180ms catch beat holding plane right at BOT's hands
        await Promise.all([
          runAnim(
            bot,
            [
              at(catchX - 24, catchY - 12, 'scale(0.94, 1.16)'),
              at(catchX - 24, catchY - 8, 'scale(1.12, 0.88)'),
              at(catchX - 24, catchY - 10, 'scale(1, 1)'),
            ],
            180,
            'ease-in-out'
          ),
          runAnim(
            plane,
            [
              at(catchX - 18, catchY - 4, 'rotate(-18deg) scale(0.96)'),
              at(catchX - 18, catchY, 'rotate(-12deg) scale(0.94)'),
              at(catchX - 18, catchY - 2, 'rotate(-14deg) scale(0.92)'),
            ],
            180,
            'ease-in-out'
          ),
        ]);
        if (!mountedRef.current) return;

        // BOT lands carrying the plane to drop position
        await Promise.all([
          runAnim(
            bot,
            [
              at(catchX - 24, catchY - 10),
              at(catchX - 24, floorY, 'scale(1.16, 0.86)'),
              at(catchX - 24, floorY, 'scale(1, 1)'),
            ],
            260,
            'ease-in-out'
          ),
          runAnim(
            plane,
            [
              at(catchX - 18, catchY - 2, 'rotate(-14deg) scale(0.92)'),
              at(catchX - 18, floorY + 8, 'rotate(-14deg) scale(0.8)'),
            ],
            260,
            'ease-in-out'
          ),
        ]);
        if (!mountedRef.current) return;

        // Hide the plane at the EXACT moment the card mounts & unfolds from BOT's drop spot
        const dropX = catchX - 10;
        const dropY = floorY + 12;
        plane.style.display = 'none';
        setCardVisible(true);
        setCardUnfoldKey((k) => k + 1);
        setStampVisible(false);

        // Wait one animation frame so planeNoteRef has its exact resting DOM rect
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => resolve());
        });
        if (!mountedRef.current) return;

        const noteEl = planeNoteRef.current;
        if (noteEl) {
          const nr = rel(noteEl);
          const dx = Math.round(dropX - (nr.x + nr.w / 2));
          const dy = Math.round(dropY - (nr.y + nr.h / 2));
          await runAnim(
            noteEl,
            [
              {
                transform: `translate3d(${dx}px, ${dy}px, 0) scale(0.15, 0.08) rotate(-14deg)`,
                opacity: 0.9,
              },
              {
                transform: 'translate3d(0, 0, 0) scale(1.04) rotate(1deg)',
                opacity: 1,
                offset: 0.72,
              },
              {
                transform: 'translate3d(0, 0, 0) scale(1) rotate(0deg)',
                opacity: 1,
              },
            ],
            360,
            'cubic-bezier(0.22, 1, 0.36, 1)'
          );
        }
        if (!mountedRef.current) return;

        // Clear ~140ms pause so unfolded card text is readable before the stamp slams
        await new Promise<void>((resolve) => {
          const tid = window.setTimeout(resolve, 140);
          timersRef.current.push(tid);
        });
        if (!mountedRef.current) return;

        // Position BOT onto the card's top edge
        const nr = rel(planeNoteRef.current);
        const hopX = nr.w > 0 ? nr.x + nr.w - 28 : catchX - 24;
        const hopY = nr.h > 0 ? nr.y - 44 : floorY;
        await runAnim(bot, [at(catchX - 24, floorY), at(hopX, hopY)], 210, 'ease-out');
        if (!mountedRef.current) return;

        // Slam red DELIVERED stamp + trigger subtle desk shake on the exact same frame
        setStampVisible(true);
        setStampSlamKey((k) => k + 1);
        setDeskShakeKey((k) => k + 1);

        await new Promise<void>((resolve) => {
          const tid = window.setTimeout(resolve, 160);
          timersRef.current.push(tid);
        });
        if (!mountedRef.current) return;

        // Quick double-hop on the card's top edge
        for (let i = 0; i < 2; i += 1) {
          await runAnim(
            bot,
            [at(hopX, hopY), at(hopX, hopY - 16), at(hopX, hopY)],
            220,
            'ease-out'
          );
          if (!mountedRef.current) return;
        }

        window.clearInterval(frameTimer);
        hideActors();
        setPhase('delivered');
        onDelivered?.();
      };

      void sequence();
    },
    [hideActors, rel, runAnim, spawnTrailDot]
  );

  const resetSendState = useCallback(() => {
    clearScheduled();
    hideActors();
    setPhase('idle');
    setStampVisible(false);
  }, [clearScheduled, hideActors]);

  // Always use the upgraded shaded BOT sprite from src/data/pets.ts
  const botFrames = PETS.bot.frames.walk;
  const activeBotFrame = botFrames[botFrameIdx % botFrames.length] ?? PETS.bot.frames.idle[0] ?? [];
  const bw = activeBotFrame[0]?.length ?? PETS.bot.width;
  const bh = activeBotFrame.length || PETS.bot.height;

  return (
    <ContactSendContext.Provider
      value={{
        deskRef,
        planeNoteRef,
        submitBtnRef,
        phase,
        cardVisible,
        stampVisible,
        deskShakeKey,
        cardUnfoldKey,
        stampSlamKey,
        startPending,
        triggerSuccess,
        triggerFailure,
        resetSendState,
      }}
    >
      <div ref={stageRef} style={{ position: 'relative' }}>
        {children}

        {/* Pixel paper plane flying from PING.MSG to the desk */}
        <div
          ref={planeElRef}
          aria-hidden="true"
          style={{
            display: 'none',
            position: 'absolute',
            left: 0,
            top: 0,
            width: 40,
            height: 26,
            background: '#f5f0e6',
            clipPath: 'polygon(0 0, 100% 50%, 0 100%, 22% 50%)',
            pointerEvents: 'none',
            zIndex: 46,
            filter: 'drop-shadow(0 4px 6px rgba(0, 0, 0, 0.45))',
          }}
        />

        {/* Always BOT sprite catching the plane and hopping */}
        <div
          ref={botElRef}
          aria-hidden="true"
          style={{
            display: 'none',
            position: 'absolute',
            left: 0,
            top: 0,
            width: 48,
            height: 44,
            pointerEvents: 'none',
            zIndex: 45,
          }}
        >
          <svg
            viewBox={`0 0 ${bw} ${bh}`}
            width="48"
            height="44"
            shapeRendering="crispEdges"
            style={{ display: 'block', imageRendering: 'pixelated' }}
          >
            {activeBotFrame.map((row, r) =>
              [...row].map((ch, c) =>
                ch === '.' ? null : (
                  <rect
                    key={`${r}-${c}`}
                    x={c}
                    y={r}
                    width={1}
                    height={1}
                    fill={getPetColor('bot', ch)}
                  />
                )
              )
            )}
          </svg>
        </div>
      </div>
    </ContactSendContext.Provider>
  );
}

export function useContactSend(): ContactSendContextValue {
  const ctx = useContext(ContactSendContext);
  if (!ctx) {
    throw new Error('useContactSend must be used inside ContactSendProvider');
  }
  return ctx;
}
