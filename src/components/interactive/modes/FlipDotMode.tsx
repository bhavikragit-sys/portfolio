'use client';

import { useRef, useState } from 'react';
import styles from '../DotMatrixConsole.module.scss';

const COLS = 16;
const ROWS = 10;
const SIZE = COLS * ROWS;

function fromPattern(rows: string[], color: 1 | 2): number[] {
  const out = new Array<number>(SIZE).fill(0);
  rows.forEach((line, r) => {
    for (let c = 0; c < Math.min(COLS, line.length); c += 1) {
      if (line[c] === '#') out[r * COLS + c] = color;
    }
  });
  return out;
}

const PRESETS: Record<'prompt' | 'heart' | 'smile', number[]> = {
  prompt: fromPattern(
    [
      '................',
      '..#.............',
      '...##...........',
      '.....##.........',
      '...##...........',
      '..#.............',
      '.......######...',
      '................',
      '................',
      '................',
    ],
    1
  ),
  heart: fromPattern(
    [
      '................',
      '....###..###....',
      '...####..####...',
      '...##########...',
      '....########....',
      '.....######.....',
      '......####......',
      '.......##.......',
      '................',
      '................',
    ],
    2
  ),
  smile: fromPattern(
    [
      '................',
      '.....######.....',
      '....#......#....',
      '...#..#..#..#...',
      '...#........#...',
      '...#.#....#.#...',
      '...#..####..#...',
      '....#......#....',
      '.....######.....',
      '................',
    ],
    1
  ),
};

export function FlipDotMode() {
  const [grid, setGrid] = useState<number[]>(() => [...PRESETS.prompt]);
  const paintingRef = useRef<number | null>(null);

  const flipDot = (idx: number, forcedValue?: number) => {
    setGrid((prev) => {
      const next = [...prev];
      const current = prev[idx] ?? 0;
      next[idx] = forcedValue !== undefined ? forcedValue : (current + 1) % 3;
      return next;
    });
  };

  const filledCount = grid.reduce((acc, v) => acc + (v > 0 ? 1 : 0), 0);

  return (
    <>
      <div
        className={styles.screen}
        onPointerUp={() => {
          paintingRef.current = null;
        }}
        onPointerLeave={() => {
          paintingRef.current = null;
        }}
      >
        <div
          className={styles.flipGrid}
          role="grid"
          aria-label="Interactive 16 by 10 flip-dot pixel board. Click or drag to cycle white, red, or off."
        >
          {grid.map((val, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Dot ${idx + 1}, ${val === 0 ? 'off' : val === 1 ? 'white' : 'red'}`}
              className={`${styles.flipDot} ${
                val === 1 ? styles.flipWhite : val === 2 ? styles.flipRed : ''
              }`}
              onPointerDown={(e) => {
                e.preventDefault();
                const nextVal = ((val + 1) % 3) as 0 | 1 | 2;
                paintingRef.current = nextVal;
                flipDot(idx, nextVal);
              }}
              onPointerEnter={() => {
                if (paintingRef.current !== null) {
                  flipDot(idx, paintingRef.current);
                }
              }}
            />
          ))}
        </div>
      </div>

      <div className={styles.footer}>
        <span className={styles.readout}>
          {String(filledCount).padStart(3, '0')} <em>DOTS</em>
        </span>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.miniBtn}
            onClick={() => setGrid([...PRESETS.prompt])}
            aria-label="Load prompt glyph"
          >
            &gt;_
          </button>
          <button
            type="button"
            className={styles.miniBtn}
            onClick={() => setGrid([...PRESETS.heart])}
            aria-label="Load heart glyph"
          >
            ♥
          </button>
          <button
            type="button"
            className={styles.miniBtn}
            onClick={() => setGrid([...PRESETS.smile])}
            aria-label="Load smiley glyph"
          >
            ☺
          </button>
          <button
            type="button"
            className={styles.miniBtn}
            onClick={() => setGrid(new Array<number>(SIZE).fill(0))}
          >
            CLR
          </button>
        </div>
      </div>
    </>
  );
}
