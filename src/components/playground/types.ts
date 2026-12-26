export type GameId = 'stellar' | 'hex' | 'vector';

export interface GameMeta {
  id: GameId;
  file: string;
  title: string;
  desc: string;
  controls: string;
}

export const PLAYGROUND_GAMES: readonly GameMeta[] = [
  {
    id: 'stellar',
    file: 'stellar.sys',
    title: 'STELLAR.SYS',
    desc: 'Pixel invader shooter with three enemy tiers, shields, and power-ups.',
    controls: '←→ MOVE · SPACE FIRE · P PAUSE · SHIFT+R RESTART',
  },
  {
    id: 'hex',
    file: 'hex.blocks',
    title: 'HEX.BLOCKS',
    desc: 'Brutalist Tetris with 7-bag pieces, ghost outline, hold box, and wall kicks.',
    controls: '←→ MOVE · ↑ ROTATE · ↓ SOFT · SPACE DROP · C HOLD',
  },
  {
    id: 'vector',
    file: 'vector.rock',
    title: 'VECTOR.ROCK',
    desc: 'Wireframe asteroids with inertia thrust, splitting shards, and UFO hunters.',
    controls: '←→ TURN · ↑ THRUST · SPACE FIRE · P PAUSE',
  },
] as const;

export function readBestScore(id: GameId): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(`portfolio_pg_best_${id}`);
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
      window.localStorage.setItem(`portfolio_pg_best_${id}`, String(best));
    } catch {
      // ignore storage errors
    }
  }
  return best;
}

export function drawDraftingBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
): void {
  ctx.fillStyle = '#0a0a0a';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0.5; x < w; x += 18) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = 0.5; y < h; y += 18) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();

  // Subtle CRT horizontal scanline texture
  ctx.fillStyle = 'rgba(255, 255, 255, 0.018)';
  for (let y = 0; y < h; y += 3) {
    ctx.fillRect(0, y, w, 1);
  }
}
