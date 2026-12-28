'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { JourneyActivityData } from '@/lib/journey/types';
import { PETS, getPetColor } from '@/data/pets';
import styles from './CitySys.module.scss';

export type CityFilter = 'both' | 'gh' | 'lc';

interface CityWeek {
  weekStart: string;
  weekEnd: string;
  label: string;
  gh: number;
  lc: number;
  ghKnown: boolean;
  lcKnown: boolean;
}

interface Props {
  data: JourneyActivityData;
  loading?: boolean;
}

const STEP_X = 44;
const CANVAS_H = 320;
const STREET_Y = 260;
const CAT_FLOOR_Y = 284;

export function CitySys({ data, loading = false }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [filter, setFilter] = useState<CityFilter>('both');
  const filterRef = useRef<CityFilter>('both');

  // Normalize to the latest 52 weeks from the real Journey data source
  const weeks = useMemo<CityWeek[]>(() => {
    const raw = data.weeks.slice(-52);
    return raw.map((w) => ({
      weekStart: w.weekStart,
      weekEnd: w.weekEnd,
      label: w.label,
      gh: w.github ?? 0,
      lc: w.leetcode ?? 0,
      ghKnown: w.github !== null,
      lcKnown: w.leetcode !== null,
    }));
  }, [data.weeks]);

  const totals = useMemo(() => {
    const ghSum = weeks.reduce((acc, w) => acc + w.gh, 0);
    const lcSum = weeks.reduce((acc, w) => acc + w.lc, 0);
    return {
      gh: data.github.available ? (data.github.total ?? ghSum) : ghSum,
      lc: data.leetcode.available ? (data.leetcode.total ?? lcSum) : lcSum,
    };
  }, [weeks, data.github.available, data.github.total, data.leetcode.available, data.leetcode.total]);

  const busiestIndex = useMemo(() => {
    if (weeks.length === 0) return -1;
    let bestIdx = 0;
    let bestSum = (weeks[0]?.gh ?? 0) + (weeks[0]?.lc ?? 0);
    for (let i = 1; i < weeks.length; i += 1) {
      const sum = (weeks[i]?.gh ?? 0) + (weeks[i]?.lc ?? 0);
      if (sum > bestSum) {
        bestSum = sum;
        bestIdx = i;
      }
    }
    return bestSum > 0 ? bestIdx : -1;
  }, [weeks]);

  const [selected, setSelected] = useState(() =>
    Math.max(0, Math.min(weeks.length - 1, busiestIndex >= 0 ? busiestIndex : 35))
  );
  const selectedRef = useRef(selected);

  useEffect(() => {
    filterRef.current = filter;
  }, [filter]);

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  // Clamp selected if week count changes
  useEffect(() => {
    if (weeks.length === 0) return;
    if (selectedRef.current >= weeks.length) {
      const next = weeks.length - 1;
      selectedRef.current = next;
      const t = window.setTimeout(() => setSelected(next), 0);
      return () => window.clearTimeout(t);
    }
  }, [weeks.length]);

  const bothUnavailable = !data.github.available && !data.leetcode.available;
  const isEmpty = weeks.length === 0;

  useEffect(() => {
    if (loading || bothUnavailable || isEmpty) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let visible = true;
    let tabVisible = !document.hidden;
    let width = Math.max(300, canvas.clientWidth || 600);
    let cam = selectedRef.current * STEP_X;
    let petX = selectedRef.current * STEP_X;
    let hover = -1;
    let overCat = false;
    let drag: { x: number; startSel: number; moved: boolean; mode: 'street' | 'cat' } | null = null;

    const isOnCat = (clientX: number, clientY: number) => {
      const r = canvas.getBoundingClientRect();
      const lx = clientX - r.left;
      const ly = clientY - r.top;
      const catScreenX = width / 2 + petX - cam;
      return Math.abs(lx - catScreenX) <= 28 && ly >= CAT_FLOOR_Y - 40 && ly <= CAT_FLOOR_Y + 12;
    };

    const syncCursor = () => {
      if (drag?.mode === 'cat') {
        canvas.style.cursor = 'grabbing';
        canvas.dataset.dragging = 'true';
      } else if (overCat) {
        canvas.style.cursor = 'grab';
        delete canvas.dataset.dragging;
      } else {
        canvas.style.cursor = 'ew-resize';
        delete canvas.dataset.dragging;
      }
    };

    const pick = (i: number) => {
      const clamped = Math.max(0, Math.min(weeks.length - 1, i));
      if (clamped !== selectedRef.current) {
        selectedRef.current = clamped;
        setSelected(clamped);
      }
    };

    const atClientX = (clientX: number) => {
      const r = canvas.getBoundingClientRect();
      return Math.round((clientX - r.left - width / 2 + cam) / STEP_X);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.round(canvas.clientWidth);
      if (nextW <= 0) return;
      width = nextW;
      if (
        canvas.width !== Math.round(nextW * dpr) ||
        canvas.height !== Math.round(CANVAS_H * dpr)
      ) {
        canvas.width = Math.round(nextW * dpr);
        canvas.height = Math.round(CANVAS_H * dpr);
      }
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const box = (col: string, x: number, y: number, w: number, h: number) => {
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(x), Math.round(y), w, h);
    };

    // Draw our actual shaded 3-tone CAT sprite from pets.ts anchored flush on the street line
    const drawCat = (cx: number, floorY: number, facingLeft: boolean, walking: boolean, frameIdx: number) => {
      const list = walking ? PETS.cat.frames.walk : PETS.cat.frames.idle;
      const frame = list[frameIdx % list.length] ?? PETS.cat.frames.idle[0];
      if (!frame) return;

      let lastSolid = frame.length - 1;
      for (let r = frame.length - 1; r >= 0; r -= 1) {
        if (/[a-z]/i.test(frame[r] ?? '')) {
          lastSolid = r;
          break;
        }
      }

      const px = 3;
      const fw = frame[0]?.length ?? PETS.cat.width;
      ctx.save();
      ctx.translate(Math.round(cx), Math.round(floorY));
      if (facingLeft) ctx.scale(-1, 1);

      const ox = -Math.floor((fw * px) / 2);
      const oy = -(lastSolid + 1) * px;

      for (let r = 0; r < frame.length; r += 1) {
        const row = frame[r];
        if (!row) continue;
        for (let c = 0; c < row.length; c += 1) {
          const ch = row[c] ?? '.';
          if (ch === '.') continue;
          ctx.fillStyle = getPetColor('cat', ch);
          ctx.fillRect(ox + c * px, oy + r * px, px, px);
        }
      }
      ctx.restore();
    };

    const draw = (t: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const goal = selectedRef.current * STEP_X;
      cam += (goal - cam) * (calm ? 1 : 0.09);

      const walking = Math.abs(goal - petX) > 2;
      const facingLeft = goal < petX;
      petX += calm
        ? goal - petX
        : Math.sign(goal - petX) *
          Math.min(Math.abs(goal - petX), Math.max(1.5, Math.abs(goal - petX) * 0.05));

      // Night sky background
      box('#0a0a0e', 0, 0, width, CANVAS_H);

      // Subtle parallax stars
      for (let i = 0; i < 30; i += 1) {
        const sx = ((i * 137 - ((cam * 0.05) % width)) + width * 9) % width;
        box('#57534e', sx, (i * 71) % 140, 2, 2);
      }

      // Moon
      box('#ece9e1', width - 56, 32, 20, 20);
      box('#0a0a0e', width - 62, 26, 16, 16);

      // Street surface & dashed center line
      box('#1c1917', 0, STREET_Y, width, CANVAS_H - STREET_Y);
      box('#57534e', 0, STREET_Y, width, 3);
      for (let a = -((cam % 40) + 40) % 40; a < width; a += 40) {
        box('#57534e', a, 290, 18, 3);
      }

      const activeFilter = filterRef.current;

      weeks.forEach((w, i) => {
        const a = width / 2 + i * STEP_X - cam - 17;
        if (a < -50 || a > width + 20) return;

        const g = activeFilter === 'lc' ? 0 : w.gh;
        const l = activeFilter === 'gh' ? 0 : w.lc;
        const isOn = i === selectedRef.current || i === hover;

        if (!g && !l) {
          // Quiet weeks: alternating pixel tree and street lamp
          if (i % 2) {
            box('#78350f', a + 15, 246, 4, 14);
            box('#166534', a + 7, 230, 20, 16);
            box('#15803d', a + 11, 222, 12, 8);
          } else {
            box('#57534e', a + 16, 232, 3, 28);
            box('#fde68a', a + 12, 228, 11, 6);
          }
        } else {
          // Height: GitHub scales normally; LEETCODE-only filter boosts LC-active buildings
          const h =
            activeFilter === 'lc'
              ? 22 + Math.min(l, 12) * 8
              : 18 + Math.min(g, 15) * 11;

          box(isOn ? '#4b4b5a' : '#2a2a34', a, STREET_Y - h, 34, h);
          box(isOn ? '#ece9e1' : '#55556a', a, STREET_Y - h, 34, 3);

          // Lit windows
          let n = 0;
          for (let yy = STREET_Y - h + 8; yy < 250; yy += 11) {
            for (let c = 0; c < 3; c += 1, n += 1) {
              const litGreen = g > 0 && (n * 7 + i) % 5 !== 0;
              const litLc = activeFilter === 'lc' && l > 0 && (n * 5 + i) % 4 === 0;
              box(
                litGreen ? '#35f26a' : litLc ? '#ff5022' : '#14141a',
                a + 5 + c * 10,
                yy,
                5,
                6
              );
            }
          }

          // LeetCode blinking red rooftop antenna
          if (l > 0) {
            const m = 10 + Math.min(l, 6) * 7;
            box('#8d8a84', a + 16, STREET_Y - h - m, 2, m);
            const blinkOn = calm || Math.floor(t / 500 + i) % 3 !== 0;
            box(blinkOn ? '#ff2b24' : '#7f1d1d', a + 13, STREET_Y - h - m - 6, 8, 6);
          }

          // Busiest week yellow rooftop flag
          if (i === busiestIndex) {
            box('#ece9e1', a + 27, STREET_Y - h - 20, 2, 20);
            box('#fbbf24', a + 29, STREET_Y - h - 20, 12, 8);
          }
        }

        // Selected / hovered street marker bar
        if (isOn) {
          box('#35f26a', a, 265, 34, 3);
        }

        // Month tick label
        const prev = weeks[i - 1];
        if (i === 0 || (prev && w.weekStart.slice(5, 7) !== prev.weekStart.slice(5, 7))) {
          ctx.fillStyle = '#a8a29e';
          ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.textAlign = 'left';
          const monthLabel = new Date(w.weekStart + 'T00:00:00Z')
            .toLocaleString('en', { month: 'short', timeZone: 'UTC' })
            .toUpperCase();
          ctx.fillText(monthLabel, a, 312);
        }
      });

      const catFrameIdx = walking ? Math.floor(t / 140) : Math.floor(t / 900);
      drawCat(width / 2 + petX - cam, CAT_FLOOR_Y, facingLeft && walking, walking, catFrameIdx);
    };

    const tick = (t: number) => {
      if (visible && tabVisible) {
        draw(t);
      }
      raf = requestAnimationFrame(tick);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        pick(selectedRef.current - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        pick(selectedRef.current + 1);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId);
      const grabbingCat = isOnCat(e.clientX, e.clientY);
      drag = {
        x: e.clientX,
        startSel: selectedRef.current,
        moved: false,
        mode: grabbingCat ? 'cat' : 'street',
      };
      syncCursor();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (drag) {
        if (drag.mode === 'cat') {
          drag.moved = true;
          const r = canvas.getBoundingClientRect();
          const worldX = e.clientX - r.left - width / 2 + cam;
          const clampedX = Math.max(0, Math.min((weeks.length - 1) * STEP_X, worldX));
          petX = clampedX;
          pick(Math.round(clampedX / STEP_X));
          syncCursor();
          return;
        }
        const dx = drag.x - e.clientX;
        if (Math.abs(dx) > 6) drag.moved = true;
        if (drag.moved) pick(drag.startSel + Math.round(dx / 30));
      } else {
        hover = atClientX(e.clientX);
        overCat = isOnCat(e.clientX, e.clientY);
        syncCursor();
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (drag && !drag.moved && drag.mode === 'street') pick(atClientX(e.clientX));
      drag = null;
      overCat = isOnCat(e.clientX, e.clientY);
      syncCursor();
    };

    const onPointerCancel = () => {
      drag = null;
      overCat = false;
      syncCursor();
    };

    const onPointerLeave = () => {
      hover = -1;
      overCat = false;
      syncCursor();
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

    canvas.addEventListener('keydown', onKeyDown);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerCancel);
    canvas.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisChange);

    draw(performance.now());
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener('keydown', onKeyDown);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerCancel);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, [weeks, busiestIndex, loading, bothUnavailable, isEmpty]);

  const activeWeek = weeks[selected];
  const readoutText = useMemo(() => {
    if (loading) return 'loading 52-week activity...';
    if (bothUnavailable) return 'activity feeds unavailable right now';
    if (!activeWeek) return 'no weekly activity recorded yet';

    const parts: string[] = [activeWeek.weekStart];
    if (filter !== 'lc') {
      parts.push(
        activeWeek.ghKnown
          ? `${activeWeek.gh} contributions`
          : 'github unavailable'
      );
    }
    if (filter !== 'gh') {
      parts.push(
        activeWeek.lcKnown
          ? `${activeWeek.lc} submissions`
          : 'leetcode unavailable'
      );
    }
    if (selected === busiestIndex) {
      parts.push('busiest week');
    }
    const cachedSources: string[] = [];
    if (filter !== 'lc' && data.github.cached && data.github.message) {
      cachedSources.push(`gh: ${data.github.message.toLowerCase()}`);
    }
    if (filter !== 'gh' && data.leetcode.cached && data.leetcode.message) {
      cachedSources.push(`lc: ${data.leetcode.message.toLowerCase()}`);
    }
    if (cachedSources.length > 0) {
      parts.push(`cached (${cachedSources.join(', ')})`);
    }
    return parts.join('  ·  ');
  }, [
    loading,
    bothUnavailable,
    activeWeek,
    filter,
    selected,
    busiestIndex,
    data.github.cached,
    data.github.message,
    data.leetcode.cached,
    data.leetcode.message,
  ]);

  return (
    <div className={styles.root}>
      <div className={styles.controls}>
        <div
          className={styles.filterRow}
          role="group"
          aria-label="Filter weekly activity"
        >
          <button
            type="button"
            className={styles.filterBtn}
            aria-pressed={filter === 'both'}
            onClick={() => setFilter('both')}
          >
            BOTH
          </button>
          <button
            type="button"
            className={styles.filterBtn}
            aria-pressed={filter === 'gh'}
            onClick={() => setFilter('gh')}
          >
            GITHUB · {totals.gh}
          </button>
          <button
            type="button"
            className={styles.filterBtn}
            aria-pressed={filter === 'lc'}
            onClick={() => setFilter('lc')}
          >
            LEETCODE · {totals.lc}
          </button>
        </div>
      </div>

      <section className={styles.win} aria-label="CITY.SYS weekly activity city">
        <span className={`${styles.handle} ${styles.hTL}`} aria-hidden="true" />
        <span className={`${styles.handle} ${styles.hTR}`} aria-hidden="true" />
        <span className={`${styles.handle} ${styles.hBL}`} aria-hidden="true" />
        <span className={`${styles.handle} ${styles.hBR}`} aria-hidden="true" />
        <span className={styles.tag}>CITY.SYS</span>

        {loading ? (
          <div className={styles.stateBox} role="status">
            <span className={styles.stateTitle}>LOADING FEED</span>
            <p className={styles.stateText}>
              Fetching 52 weeks of GitHub and LeetCode activity…
            </p>
          </div>
        ) : bothUnavailable ? (
          <div className={styles.stateBox} role="alert">
            <span className={styles.stateTitle}>FEED UNAVAILABLE</span>
            <p className={styles.stateText}>
              Could not load GitHub or LeetCode activity right now. Try refreshing in a moment.
            </p>
          </div>
        ) : isEmpty ? (
          <div className={styles.stateBox} role="status">
            <span className={styles.stateTitle}>NO DATA</span>
            <p className={styles.stateText}>
              No weekly activity records found for the last 52 weeks.
            </p>
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            className={styles.canvas}
            tabIndex={0}
            aria-label="Pixel night city of 52 weeks of coding activity. Drag horizontally, click a building, or use left and right arrow keys to change week."
          />
        )}

        <div className={styles.readout} aria-live="polite">
          {readoutText}
        </div>
      </section>
    </div>
  );
}
