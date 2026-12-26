export type GameId = 'cat' | 'stellar' | 'bun';

export interface GameMeta {
  id: GameId;
  file: string;
  title: string;
  desc: string;
  controls: string;
}

export const PLAYGROUND_GAMES: readonly GameMeta[] = [
  {
    id: 'cat',
    file: 'cat.pounce',
    title: 'CAT.POUNCE',
    desc: 'Dash and pounce laser dots with the #ff2b24 cat, dodge roombas, grab catnip.',
    controls: 'WASD / ←→↑↓ MOVE · SPACE POUNCE · P PAUSE',
  },
  {
    id: 'stellar',
    file: 'bot.blast',
    title: 'BOT.BLAST',
    desc: 'Tactical invader shooter starring BOT with shields, UFO drops, and auto-fire.',
    controls: '←→ / AD MOVE · SPACE FIRE · P PAUSE · SHIFT+R RESTART',
  },
  {
    id: 'bun',
    file: 'bun.hop',
    title: 'BUN.HOP',
    desc: 'Rhythmic endless runner with double-jump, fast-fall stomp, and 404 barriers.',
    controls: 'SPACE / ↑ JUMP (×2) · ↓ DUCK / STOMP · P PAUSE',
  },
] as const;

export function readBestScore(id: GameId): number {
  if (typeof window === 'undefined') return 0;
  try {
    const key = id === 'stellar' ? 'portfolio_pg_best_stellar' : `portfolio_pg_best_${id}`;
    const raw = window.localStorage.getItem(key);
    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? Math.floor(num) : 0;
  } catch {
    return 0;
  }
}

export function writeBestScore(id: GameId, score: number): number {
  const key = id === 'stellar' ? 'portfolio_pg_best_stellar' : `portfolio_pg_best_${id}`;
  const best = Math.max(readBestScore(id), Math.floor(score));
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(key, String(best));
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
