'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { PETS, getPetColor } from '@/data/pets';
import styles from './EducationLog.module.scss';

interface EduModule {
  id: 'ycce' | 'class-12' | 'class-10';
  tab: string;
  tabTone: 'orange' | 'blue' | 'ink';
  title: string;
  meta: string;
  subtitle: string;
  current?: boolean;
  cardClass: string;
}

const EDU_MODULES: readonly EduModule[] = [
  {
    id: 'ycce',
    tab: 'YCCE.EDU',
    tabTone: 'orange',
    title: 'B.Tech CSE',
    meta: '2025–2029',
    subtitle: 'Yeshwantrao Chavan College of Engineering, Nagpur',
    current: true,
    cardClass: 'cardYcce',
  },
  {
    id: 'class-12',
    tab: 'CLASS_12.LOG',
    tabTone: 'blue',
    title: 'Class 12, 82%',
    meta: '2025',
    subtitle: 'Adarsh Sanskar Vidyalaya, Nagpur',
    cardClass: 'cardTwelve',
  },
  {
    id: 'class-10',
    tab: 'CLASS_10.LOG',
    tabTone: 'ink',
    title: 'Class 10, 84%',
    meta: '2023',
    subtitle: 'Kendriya Vidyalaya VSN, Nagpur',
    cardClass: 'cardTen',
  },
];

interface Point {
  x: number;
  y: number;
}

interface LayoutData {
  width: number;
  height: number;
  paths: string[];
  waypoints: Point[];
  milestoneDistances: [number, number, number];
  totalDist: number;
}

const SPEED_PX_PER_SEC = 185;
const BOT_HALF_W = 14;
const BOT_FOOT_OFFSET = 22;

function CornerHandles() {
  return (
    <>
      <span className={`${styles.handle} ${styles.hTL}`} aria-hidden="true" />
      <span className={`${styles.handle} ${styles.hTR}`} aria-hidden="true" />
      <span className={`${styles.handle} ${styles.hBL}`} aria-hidden="true" />
      <span className={`${styles.handle} ${styles.hBR}`} aria-hidden="true" />
    </>
  );
}

function measureLayout(
  canvas: HTMLDivElement,
  cards: Record<'ycce' | 'class-12' | 'class-10', HTMLLIElement | null>
): LayoutData | null {
  const ten = cards['class-10'];
  const twelve = cards['class-12'];
  const ycce = cards.ycce;
  if (!ten || !twelve || !ycce) return null;

  const cr = canvas.getBoundingClientRect();
  if (cr.width <= 0 || cr.height <= 0) return null;

  const rel = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    return {
      left: r.left - cr.left,
      right: r.right - cr.left,
      top: r.top - cr.top,
      bottom: r.bottom - cr.top,
      midY: r.top - cr.top + r.height / 2,
      midX: r.left - cr.left + r.width / 2,
    };
  };

  const r10 = rel(ten);
  const r12 = rel(twelve);
  const rY = rel(ycce);
  const isDesktop = window.matchMedia('(min-width: 1100px)').matches;

  let waypoints: Point[];
  let paths: string[];
  let milestoneIdx: [number, number, number];

  if (isDesktop) {
    // Exact edge-to-edge orthogonal connectors: Class 10 -> Class 12 -> B.Tech -> top edge
    const mid1X = Math.round((r10.right + r12.left) / 2);
    const mid2X = Math.round((r12.left + rY.right) / 2);
    const parkX = Math.round(rY.left + Math.min(116, Math.max(82, (rY.right - rY.left) * 0.32)));

    paths = [
      `M ${r10.right} ${r10.midY} L ${mid1X} ${r10.midY} L ${mid1X} ${r12.midY} L ${r12.left} ${r12.midY}`,
      `M ${r12.left} ${r12.midY - 12} L ${mid2X} ${r12.midY - 12} L ${mid2X} ${rY.midY} L ${rY.right} ${rY.midY}`,
    ];

    waypoints = [
      { x: r10.right, y: r10.midY }, // 0: start at Class 10
      { x: mid1X, y: r10.midY },
      { x: mid1X, y: r12.midY },
      { x: r12.left, y: r12.midY }, // 3: arrive Class 12
      { x: r12.left, y: r12.midY - 12 },
      { x: mid2X, y: r12.midY - 12 },
      { x: mid2X, y: rY.midY },
      { x: rY.right, y: rY.midY }, // 7: arrive B.Tech right edge
      { x: rY.right, y: rY.top },
      { x: parkX, y: rY.top }, // 9: rest cleanly on top edge of B.Tech
    ];
    milestoneIdx = [0, 3, 7];
  } else {
    // Mobile / Tablet: single vertical connector line down the left edge, traveling UP
    const railX = 11;
    const parkX = Math.round(rY.left + Math.min(112, Math.max(88, (rY.right - rY.left) * 0.35)));

    paths = [`M ${railX} ${r10.midY} L ${railX} ${rY.top}`];

    waypoints = [
      { x: railX, y: r10.midY }, // 0: start at Class 10
      { x: railX, y: r12.midY }, // 1: pass Class 12
      { x: railX, y: rY.top },   // 2: top of rail beside B.Tech
      { x: parkX, y: rY.top },   // 3: rest on top edge of B.Tech
    ];
    milestoneIdx = [0, 1, 2];
  }

  let total = 0;
  const cum: number[] = [0];
  for (let i = 1; i < waypoints.length; i += 1) {
    const a = waypoints[i - 1]!;
    const b = waypoints[i]!;
    total += Math.hypot(b.x - a.x, b.y - a.y);
    cum.push(total);
  }

  return {
    width: cr.width,
    height: cr.height,
    paths,
    waypoints,
    milestoneDistances: [
      cum[milestoneIdx[0]] ?? 0,
      cum[milestoneIdx[1]] ?? 0,
      cum[milestoneIdx[2]] ?? total,
    ],
    totalDist: Math.max(1, total),
  };
}

function sampleAt(waypoints: Point[], dist: number): {
  x: number;
  y: number;
  vertical: boolean;
  facingLeft: boolean;
} {
  if (waypoints.length === 0) return { x: 0, y: 0, vertical: false, facingLeft: false };
  if (waypoints.length === 1) return { x: waypoints[0]!.x, y: waypoints[0]!.y, vertical: false, facingLeft: false };

  let acc = 0;
  for (let i = 1; i < waypoints.length; i += 1) {
    const a = waypoints[i - 1]!;
    const b = waypoints[i]!;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const segLen = Math.hypot(dx, dy);
    if (acc + segLen >= dist || i === waypoints.length - 1) {
      const f = segLen > 0 ? Math.max(0, Math.min(1, (dist - acc) / segLen)) : 1;
      const vertical = Math.abs(dy) > Math.abs(dx) && segLen > 2;
      return {
        x: a.x + dx * f,
        y: a.y + dy * f,
        vertical,
        facingLeft: dx < -1,
      };
    }
    acc += segLen;
  }
  const last = waypoints[waypoints.length - 1]!;
  return { x: last.x, y: last.y, vertical: false, facingLeft: false };
}

export function EducationLog() {
  const canvasRef = useRef<HTMLDivElement>(null);
  const botBtnRef = useRef<HTMLButtonElement>(null);
  const cardRefs = useRef<Record<'ycce' | 'class-12' | 'class-10', HTMLLIElement | null>>({
    ycce: null,
    'class-12': null,
    'class-10': null,
  });

  const [layout, setLayout] = useState<LayoutData | null>(null);
  const layoutRef = useRef<LayoutData | null>(null);
  const [lit, setLit] = useState<{ ten: boolean; twelve: boolean; ycce: boolean }>({
    ten: false,
    twelve: false,
    ycce: false,
  });
  const litRef = useRef({ ten: false, twelve: false, ycce: false });
  const [botPose, setBotPose] = useState<{ frame: number; thrust: boolean; flip: boolean }>({
    frame: 0,
    thrust: false,
    flip: false,
  });
  const distRef = useRef(0);
  const startedRef = useRef(false);
  const playingRef = useRef(false);
  const replayRef = useRef<(() => void) | null>(null);

  const applyBotTransform = useCallback((dist: number, l: LayoutData | null) => {
    const btn = botBtnRef.current;
    if (!btn || !l) return;
    const p = sampleAt(l.waypoints, dist);
    btn.style.transform = `translate3d(${Math.round(p.x - BOT_HALF_W)}px, ${Math.round(
      p.y - BOT_FOOT_OFFSET
    )}px, 0)`;
    return p;
  }, []);

  // Measure live card edges and rebuild SVG connectors + waypoints on resize
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;

    const recalc = () => {
      const next = measureLayout(el, cardRefs.current);
      if (!next) return;
      layoutRef.current = next;
      setLayout(next);
      if (startedRef.current && !playingRef.current) {
        distRef.current = next.totalDist;
      }
      applyBotTransform(distRef.current, next);
    };

    const rafInit = requestAnimationFrame(recalc);
    const ro = new ResizeObserver(recalc);
    ro.observe(el);
    window.addEventListener('resize', recalc);
    return () => {
      cancelAnimationFrame(rafInit);
      ro.disconnect();
      window.removeEventListener('resize', recalc);
    };
  }, [applyBotTransform]);

  // Trigger BOT journey once on scroll into view (or skip straight to parked on reduced motion)
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let lastTs = 0;
    let tabVisible = !document.hidden;
    let walkAcc = 0;
    let lastFrame = 0;
    let lastThrust = false;
    let lastFlip = false;

    const parkImmediately = () => {
      const l = layoutRef.current;
      if (!l) return;
      startedRef.current = true;
      playingRef.current = false;
      distRef.current = l.totalDist;
      litRef.current = { ten: true, twelve: true, ycce: true };
      setLit({ ten: true, twelve: true, ycce: true });
      setBotPose({ frame: 0, thrust: false, flip: false });
      applyBotTransform(l.totalDist, l);
    };

    const step = (ts: number) => {
      if (!playingRef.current) return;
      const l = layoutRef.current;
      if (!l) {
        raf = requestAnimationFrame(step);
        return;
      }
      if (!tabVisible) {
        lastTs = ts;
        raf = requestAnimationFrame(step);
        return;
      }

      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
      lastTs = ts;

      distRef.current = Math.min(l.totalDist, distRef.current + SPEED_PX_PER_SEC * dt);
      const pos = applyBotTransform(distRef.current, l);

      // Update card highlight borders as BOT arrives
      const [m10, m12, mY] = l.milestoneDistances;
      const nextLit = {
        ten: distRef.current >= m10 - 2,
        twelve: distRef.current >= m12 - 2,
        ycce: distRef.current >= mY - 2,
      };
      if (
        nextLit.ten !== litRef.current.ten ||
        nextLit.twelve !== litRef.current.twelve ||
        nextLit.ycce !== litRef.current.ycce
      ) {
        litRef.current = nextLit;
        setLit(nextLit);
      }

      walkAcc += dt;
      const frame = Math.floor(walkAcc / 0.16) % 2;
      const thrust = Boolean(pos?.vertical);
      const flip = Boolean(pos?.facingLeft && !pos.vertical);
      if (frame !== lastFrame || thrust !== lastThrust || flip !== lastFlip) {
        lastFrame = frame;
        lastThrust = thrust;
        lastFlip = flip;
        setBotPose({ frame, thrust, flip });
      }

      if (distRef.current >= l.totalDist) {
        playingRef.current = false;
        setBotPose({ frame: 0, thrust: false, flip: false });
        return;
      }

      raf = requestAnimationFrame(step);
    };

    const startJourney = () => {
      if (calm) {
        parkImmediately();
        return;
      }
      startedRef.current = true;
      playingRef.current = true;
      distRef.current = 0;
      lastTs = 0;
      walkAcc = 0;
      litRef.current = { ten: true, twelve: false, ycce: false };
      setLit({ ten: true, twelve: false, ycce: false });
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(step);
    };

    replayRef.current = startJourney;

    if (calm) {
      const t = window.setTimeout(parkImmediately, 60);
      return () => window.clearTimeout(t);
    }

    const onVisChange = () => {
      tabVisible = !document.hidden;
    };
    document.addEventListener('visibilitychange', onVisChange);

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !startedRef.current) {
          startJourney();
          io.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    io.observe(el);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, [applyBotTransform]);

  const botFrames = botPose.thrust ? PETS.bot.frames.idle : PETS.bot.frames.walk;
  const activeFrame = botFrames[botPose.frame % botFrames.length] ?? PETS.bot.frames.idle[0] ?? [];
  const fw = activeFrame[0]?.length ?? PETS.bot.width;
  const fh = activeFrame.length || PETS.bot.height;

  return (
    <div className={styles.eduBlock}>
      <h3 className={styles.subHeading}>Education</h3>

      <div className={styles.canvas} ref={canvasRef}>
        {/* Crisp 1px orthogonal SVG connectors meeting exact card edges */}
        {layout && (
          <svg
            className={styles.connectors}
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            fill="none"
            aria-hidden="true"
          >
            {layout.paths.map((d, i) => (
              <path
                key={i}
                d={d}
                stroke="rgba(236, 233, 225, 0.28)"
                strokeWidth="1"
              />
            ))}
          </svg>
        )}

        {/* Shaded BOT sprite riding connectors from Class 10 -> Class 12 -> B.Tech */}
        <button
          ref={botBtnRef}
          type="button"
          className={styles.botBtn}
          aria-label="Replay BOT education journey"
          title="Click to replay BOT journey"
          onClick={() => replayRef.current?.()}
        >
          <svg
            viewBox={`0 0 ${fw} ${fh + 4}`}
            shapeRendering="crispEdges"
            className={styles.botSvg}
            aria-hidden="true"
            style={{
              transform: botPose.flip ? 'scaleX(-1)' : undefined,
            }}
          >
            {activeFrame.map((row, r) =>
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
            {/* Subtle cyan thruster sparks when riding vertical segments */}
            {botPose.thrust && (
              <>
                <rect className={styles.spark} x={3} y={fh + (botPose.frame ? 0 : 1)} width={1} height={2} />
                <rect className={styles.spark} x={fw - 4} y={fh + (botPose.frame ? 1 : 0)} width={1} height={2} />
                <rect className={styles.spark} x={Math.floor(fw / 2)} y={fh + 1} width={1} height={botPose.frame ? 2 : 1} opacity="0.65" />
              </>
            )}
          </svg>
        </button>

        <ol className={styles.cardList}>
          {EDU_MODULES.map((mod) => {
            const litClass =
              mod.id === 'ycce' && lit.ycce
                ? styles.cardLitOrange
                : mod.id === 'class-12' && lit.twelve
                ? styles.cardLitBlue
                : mod.id === 'class-10' && lit.ten
                ? styles.cardLitInk
                : '';

            return (
              <li
                key={mod.id}
                ref={(node) => {
                  cardRefs.current[mod.id] = node;
                }}
                className={`${styles.card} ${styles[mod.cardClass]} ${litClass}`}
              >
                <CornerHandles />

                <span
                  className={`${styles.tab} ${
                    mod.tabTone === 'orange'
                      ? styles.tabOrange
                      : mod.tabTone === 'blue'
                      ? styles.tabBlue
                      : styles.tabInk
                  }`}
                >
                  {mod.tab}
                </span>

                <div className={styles.metaRow}>
                  <time className={styles.meta}>{mod.meta}</time>
                  {mod.current && (
                    <span className={styles.currentBadge}>
                      <i className={styles.pulseDot} aria-hidden="true" />
                      CURRENT
                    </span>
                  )}
                </div>

                <h4 className={styles.title}>{mod.title}</h4>
                <p className={styles.subtitle}>{mod.subtitle}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
