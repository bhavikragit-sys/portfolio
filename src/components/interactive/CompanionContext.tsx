'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { buildProjectLine, COMPANION_LINES, pickRandom } from '@/data/companion';

export type CompanionMood =
  | 'idle'
  | 'greeting'
  | 'talking'
  | 'happy'
  | 'surprised'
  | 'sleeping';

export interface CompanionBubble {
  id: number;
  text: string;
  requested: boolean; // True => announced to screen readers, bypasses 8s cooldown
}

export type CompanionEvent =
  | { type: 'greet' }
  | { type: 'section'; id: 'home' | 'projects' | 'about' | 'journey' | 'contact' }
  | {
      type: 'project';
      action: 'hover' | 'open';
      title: string;
      status: string;
      firstTech?: string;
    }
  | { type: 'game'; action: 'start' | 'gameover' | 'highscore' }
  | { type: 'topic'; topic: string }
  | { type: 'form_success' }
  | { type: 'click' }
  | { type: 'sleep' }
  | { type: 'wake' }
  | { type: 'working_on' }
  | { type: 'say_hello' };

interface CompanionContextValue {
  mood: CompanionMood;
  bubble: CompanionBubble | null;
  muted: boolean;
  toggleMute: () => void;
  pulseId: number;
  tourStep: number; // -1 when inactive
  tourTotal: number;
  startTour: () => void;
  nextTourStep: () => void;
  stopTour: () => void;
  emit: (event: CompanionEvent) => void;
  clearBubble: () => void;
}

const VISITED_KEY = 'portfolio_companion_visited';
const MUTED_KEY = 'portfolio_companion_muted';
const BUBBLE_MS = 4000;
const AUTO_COOLDOWN_MS = 8000;

const CompanionContext = createContext<CompanionContextValue | null>(null);

function getLocalGreetingBucket(hour24: number) {
  if (hour24 < 5) return 'night' as const;
  if (hour24 < 12) return 'morning' as const;
  if (hour24 < 18) return 'afternoon' as const;
  return 'evening' as const;
}

export function CompanionProvider({ children }: { children: ReactNode }) {
  const [mood, setMood] = useState<CompanionMood>('idle');
  const [bubble, setBubble] = useState<CompanionBubble | null>(null);
  const [muted, setMuted] = useState(false);
  const [pulseId, setPulseId] = useState(0);
  const [tourStep, setTourStep] = useState(-1);

  const mutedRef = useRef(false);
  const bubbleIdRef = useRef(1);
  const lastAutoAtRef = useRef(0);
  const seenSectionsRef = useRef<Set<string>>(new Set());
  const bubbleTimerRef = useRef<number | null>(null);
  const moodTimerRef = useRef<number | null>(null);
  const rapidClicksRef = useRef<number[]>([]);
  const workingIdxRef = useRef(0);
  const greetedRef = useRef(false);
  const tourProgrammaticScrollRef = useRef(false);
  const tourStepRef = useRef(-1);

  useEffect(() => {
    tourStepRef.current = tourStep;
  }, [tourStep]);

  // Restore saved Mute state
  useEffect(() => {
    try {
      const savedMute = window.localStorage.getItem(MUTED_KEY) === '1';
      mutedRef.current = savedMute;
      const t = window.setTimeout(() => setMuted(savedMute), 0);
      return () => window.clearTimeout(t);
    } catch {
      // ignore storage errors
    }
  }, []);

  const clearTimers = useCallback(() => {
    if (bubbleTimerRef.current !== null) {
      window.clearTimeout(bubbleTimerRef.current);
      bubbleTimerRef.current = null;
    }
    if (moodTimerRef.current !== null) {
      window.clearTimeout(moodTimerRef.current);
      moodTimerRef.current = null;
    }
  }, []);

  const showBubble = useCallback(
    (text: string, nextMood: CompanionMood, requested: boolean) => {
      const now = Date.now();
      if (!requested) {
        if (mutedRef.current) return;
        if (tourStepRef.current >= 0) return;
        if (now - lastAutoAtRef.current < AUTO_COOLDOWN_MS) return;
        lastAutoAtRef.current = now;
      }

      clearTimers();
      setMood(nextMood);
      setPulseId((p) => p + 1);
      setBubble({
        id: bubbleIdRef.current++,
        text,
        requested,
      });

      // Keep tour lines visible until Next / Skip / scroll; normal lines clear after 4s
      if (tourStepRef.current < 0) {
        bubbleTimerRef.current = window.setTimeout(() => {
          setBubble(null);
          setMood((m) => (m === 'sleeping' ? m : 'idle'));
        }, BUBBLE_MS);
      }
    },
    [clearTimers]
  );

  const clearBubble = useCallback(() => {
    clearTimers();
    setBubble(null);
    setMood((m) => (m === 'sleeping' ? m : 'idle'));
  }, [clearTimers]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      mutedRef.current = next;
      try {
        window.localStorage.setItem(MUTED_KEY, next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      if (next) {
        clearTimers();
        setBubble(null);
        setMood('idle');
      }
      return next;
    });
  }, [clearTimers]);

  const stopTour = useCallback(() => {
    if (tourStepRef.current < 0) return;
    tourStepRef.current = -1;
    setTourStep(-1);
    clearBubble();
  }, [clearBubble]);

  const goToTourStep = useCallback(
    (stepIdx: number) => {
      const stop = COMPANION_LINES.tour[stepIdx];
      if (!stop) {
        stopTour();
        return;
      }
      tourStepRef.current = stepIdx;
      setTourStep(stepIdx);
      tourProgrammaticScrollRef.current = true;

      const el = document.getElementById(stop.id);
      if (el) {
        const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
      }
      window.setTimeout(() => {
        tourProgrammaticScrollRef.current = false;
      }, 950);

      showBubble(stop.line, 'talking', true);
    },
    [showBubble, stopTour]
  );

  const startTour = useCallback(() => {
    goToTourStep(0);
  }, [goToTourStep]);

  const nextTourStep = useCallback(() => {
    const next = tourStepRef.current + 1;
    if (next >= COMPANION_LINES.tour.length) {
      stopTour();
      return;
    }
    goToTourStep(next);
  }, [goToTourStep, stopTour]);

  // Stop tour automatically if the visitor manually scrolls
  useEffect(() => {
    if (tourStep < 0) return;
    const onUserScroll = () => {
      if (!tourProgrammaticScrollRef.current) {
        stopTour();
      }
    };
    window.addEventListener('wheel', onUserScroll, { passive: true });
    window.addEventListener('touchmove', onUserScroll, { passive: true });
    return () => {
      window.removeEventListener('wheel', onUserScroll);
      window.removeEventListener('touchmove', onUserScroll);
    };
  }, [tourStep, stopTour]);

  const emit = useCallback(
    (event: CompanionEvent) => {
      const isPhone =
        typeof window !== 'undefined' && window.innerWidth < 768;

      switch (event.type) {
        case 'greet': {
          if (greetedRef.current) return;
          greetedRef.current = true;
          let returned = false;
          try {
            returned = window.localStorage.getItem(VISITED_KEY) === '1';
            window.localStorage.setItem(VISITED_KEY, '1');
          } catch {
            // ignore storage errors
          }
          const line = returned
            ? pickRandom(COMPANION_LINES.greetings.welcomeBack)
            : pickRandom(
                COMPANION_LINES.greetings[
                  getLocalGreetingBucket(new Date().getHours())
                ]
              );
          showBubble(line, 'greeting', false);
          return;
        }
        case 'say_hello': {
          const line = pickRandom(
            COMPANION_LINES.greetings[
              getLocalGreetingBucket(new Date().getHours())
            ]
          );
          showBubble(line, 'greeting', true);
          return;
        }
        case 'working_on': {
          const line =
            COMPANION_LINES.workingOn[
              workingIdxRef.current % COMPANION_LINES.workingOn.length
            ] ?? COMPANION_LINES.workingOn[0]!;
          workingIdxRef.current += 1;
          showBubble(line, 'talking', true);
          return;
        }
        case 'section': {
          if (seenSectionsRef.current.has(event.id)) return;
          seenSectionsRef.current.add(event.id);
          // On phones keep chatter minimal (only occasional short comments)
          if (isPhone && event.id !== 'home' && event.id !== 'contact') return;
          const pool = isPhone
            ? COMPANION_LINES.sectionsShort[event.id]
            : COMPANION_LINES.sections[event.id];
          showBubble(pickRandom(pool), 'talking', false);
          return;
        }
        case 'project': {
          if (isPhone && event.action === 'hover') return;
          const line = buildProjectLine(
            event.action,
            event.title,
            event.status,
            event.firstTech
          );
          showBubble(
            line,
            event.action === 'open' ? 'happy' : 'talking',
            event.action === 'open'
          );
          return;
        }
        case 'game': {
          if (event.action === 'start') {
            showBubble(pickRandom(COMPANION_LINES.games.brkStart), 'happy', false);
          } else if (event.action === 'gameover') {
            showBubble(pickRandom(COMPANION_LINES.games.brkOver), 'talking', false);
          } else if (event.action === 'highscore') {
            showBubble(pickRandom(COMPANION_LINES.games.brkHighScore), 'happy', false);
          }
          return;
        }
        case 'topic': {
          const key = event.topic.trim().toLowerCase();
          const pool =
            (COMPANION_LINES.formTopics as Record<string, readonly string[]>)[key] ??
            COMPANION_LINES.formTopics.custom;
          showBubble(pickRandom(pool), 'talking', false);
          return;
        }
        case 'form_success': {
          // Always show confirmation cheer even if unprompted cooldown hasn't passed
          clearTimers();
          setMood('happy');
          setPulseId((p) => p + 1);
          setBubble({
            id: bubbleIdRef.current++,
            text: pickRandom(COMPANION_LINES.formSuccess),
            requested: true,
          });
          bubbleTimerRef.current = window.setTimeout(() => {
            setBubble(null);
            setMood('idle');
          }, BUBBLE_MS);
          return;
        }
        case 'click': {
          const now = Date.now();
          rapidClicksRef.current = rapidClicksRef.current.filter(
            (ts) => now - ts < 1400
          );
          rapidClicksRef.current.push(now);
          if (rapidClicksRef.current.length >= 3) {
            rapidClicksRef.current = [];
            showBubble(pickRandom(COMPANION_LINES.surprised), 'surprised', true);
          }
          return;
        }
        case 'sleep': {
          if (tourStepRef.current >= 0) return;
          setMood('sleeping');
          return;
        }
        case 'wake': {
          setMood((m) => (m === 'sleeping' ? 'idle' : m));
          return;
        }
      }
    },
    [clearTimers, showBubble]
  );

  // Trigger initial local-time greeting shortly after mount
  useEffect(() => {
    const t = window.setTimeout(() => {
      emit({ type: 'greet' });
    }, 1800);
    return () => window.clearTimeout(t);
  }, [emit]);

  // Observe sections once so the companion comments the first time each section is seen
  useEffect(() => {
    const ids = ['projects', 'about', 'journey', 'contact'] as const;
    const observers: IntersectionObserver[] = [];

    for (const id of ids) {
      const el = document.getElementById(id);
      if (!el) continue;
      const io = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            emit({ type: 'section', id });
            io.disconnect();
          }
        },
        { threshold: 0.35 }
      );
      io.observe(el);
      observers.push(io);
    }

    return () => observers.forEach((io) => io.disconnect());
  }, [emit]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const value = useMemo<CompanionContextValue>(
    () => ({
      mood,
      bubble,
      muted,
      toggleMute,
      pulseId,
      tourStep,
      tourTotal: COMPANION_LINES.tour.length,
      startTour,
      nextTourStep,
      stopTour,
      emit,
      clearBubble,
    }),
    [
      mood,
      bubble,
      muted,
      toggleMute,
      pulseId,
      tourStep,
      startTour,
      nextTourStep,
      stopTour,
      emit,
      clearBubble,
    ]
  );

  return (
    <CompanionContext.Provider value={value}>
      {children}
    </CompanionContext.Provider>
  );
}

export function useCompanion(): CompanionContextValue {
  const ctx = useContext(CompanionContext);
  if (!ctx) {
    throw new Error('useCompanion must be used inside CompanionProvider');
  }
  return ctx;
}
