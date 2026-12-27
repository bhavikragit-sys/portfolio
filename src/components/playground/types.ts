export type GameId = 'knock' | 'missile' | 'bun_draw';

export interface GameMeta {
  id: GameId;
  file: string;
  title: string;
  desc: string;
  controls: string;
}

export const PLAYGROUND_GAMES: readonly GameMeta[] = [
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

export const PLAYGROUND_GRID_CELL = 20;

export function drawDraftingGrid(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cell = PLAYGROUND_GRID_CELL
): void {
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.055)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= w; x += cell) {
    const px = x + 0.5;
    ctx.moveTo(px, 0);
    ctx.lineTo(px, h);
  }
  for (let y = 0; y <= h; y += cell) {
    const py = y + 0.5;
    ctx.moveTo(0, py);
    ctx.lineTo(w, py);
  }
  ctx.stroke();
}

export function drawDraftingBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cell = PLAYGROUND_GRID_CELL
): void {
  ctx.fillStyle = '#0a0a0a';
  ctx.fillRect(0, 0, w, h);

  drawDraftingGrid(ctx, w, h, cell);

  // Subtle CRT horizontal scanline texture
  ctx.fillStyle = 'rgba(255, 255, 255, 0.018)';
  for (let y = 0; y < h; y += 3) {
    ctx.fillRect(0, y, w, 1);
  }
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}
