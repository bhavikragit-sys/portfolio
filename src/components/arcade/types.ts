export type GameId = 'knock' | 'missile' | 'bun_draw';

export interface GameMeta {
  id: GameId;
  file: string;
  title: string;
  desc: string;
  controls: string;
}

export const ARCADE_GAMES: readonly GameMeta[] = [
  {
    id: 'knock',
    file: 'cat.knock',
    title: 'CAT: Knock It Off',
    desc: 'Swipe a mug into a physics chain reaction across destructible shelves.',
    controls: 'DRAG & RELEASE TO SWAT · P PAUSE · R RETRY',
  },
  {
    id: 'missile',
    file: 'bot.missile',
    title: 'BOT: Missile Lock',
    desc: 'Slow-mo swipe over targets to lock up to 20 homing missiles and clear the boss.',
    controls: 'DRAG TO LOCK · RELEASE TO FIRE · P PAUSE',
  },
  {
    id: 'bun_draw',
    file: 'bun.draw',
    title: 'BUN: Draw the Way',
    desc: 'Draw smooth bridges, ramps, and shields while BUN auto-runs and chases carrots.',
    controls: 'DRAG TO DRAW · P PAUSE · R RETRY',
  },
] as const;

const STORAGE_KEYS: Record<GameId, string> = {
  knock: 'portfolio_pg_best_knock',
  missile: 'portfolio_pg_best_missile',
  bun_draw: 'portfolio_pg_best_bun_draw',
};

export function readBestScore(id: GameId): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS[id]);
    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? Math.floor(num) : 0;
  } catch {
    return 0;
  }
}

export function writeBestScore(id: GameId, score: number): number {
  const best = Math.max(readBestScore(id), Math.floor(score));
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEYS[id], String(best));
    } catch {
      // ignore storage errors
    }
  }
  return best;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}
