'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { JOURNEY_ACCOUNTS } from '@/data/journey';
import type { JourneyActivityData } from '@/lib/journey/types';
import type {
  HelixFilter,
  SelectedRungInfo,
} from '@/components/interactive/HelixCanvas';
import { EducationLog } from '@/components/interactive/EducationLog';
import { ensureGsapPlugins, gsap, ScrollTrigger, useGSAP } from '@/lib/motion/gsap';
import { ScrollHeading } from '@/components/interactive/ScrollHeading';
import styles from './Journey.module.scss';

const HelixCanvas = dynamic(
  () =>
    import('@/components/interactive/HelixCanvas').then(
      (mod) => mod.HelixCanvas
    ),
  { ssr: false }
);

export function JourneyClient({ data }: { data: JourneyActivityData }) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0);

  const [filter, setFilter] = useState<HelixFilter>('both');
  const [near, setNear] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hoverInfo, setHoverInfo] = useState<SelectedRungInfo | null>(null);
  const [pinnedInfo, setPinnedInfo] = useState<SelectedRungInfo | null>(null);
  const [stageWidth, setStageWidth] = useState(860);
  const [expandedMonth, setExpandedMonth] = useState<string | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    const t = window.setTimeout(sync, 0);
    mq.addEventListener('change', sync);
    return () => {
      window.clearTimeout(t);
      mq.removeEventListener('change', sync);
    };
  }, []);

  // Dismiss pinned dot tooltip on Escape
  useEffect(() => {
    if (!pinnedInfo) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPinnedInfo(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pinnedInfo]);

  // Track stage width for dynamic tooltip horizontal clamping
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const update = () => {
      if (stage.clientWidth > 0) setStageWidth(stage.clientWidth);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);

  // Load Three.js helix when approaching section on desktop (>= 1100px),
  // including when crossing back up from a narrower viewport / DevTools mode.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || near) return;

    const mq = window.matchMedia('(min-width: 1100px)');
    let io: IntersectionObserver | null = null;

    const detach = () => {
      if (io) {
        io.disconnect();
        io = null;
      }
    };

    const attachIfDesktop = () => {
      if (!mq.matches || io) return;
      io = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            setNear(true);
            detach();
          }
        },
        { rootMargin: '320px 0px' }
      );
      io.observe(el);
    };

    attachIfDesktop();
    mq.addEventListener('change', attachIfDesktop);
    return () => {
      mq.removeEventListener('change', attachIfDesktop);
      detach();
    };
  }, [near]);

  // Pinned ScrollTrigger timeline strictly on desktop (>= 1100px)
  useGSAP(
    () => {
      if (reducedMotion || webglFailed) return;
      ensureGsapPlugins();
      const stage = stageRef.current;
      if (!stage) return;

      const mm = gsap.matchMedia();
      mm.add('(min-width: 1100px) and (prefers-reduced-motion: no-preference)', () => {
        gsap.to(
          {},
          {
            scrollTrigger: {
              trigger: stage,
              start: 'top 14%',
              end: () => `+=${Math.round(Math.max(980, window.innerHeight * 1.65))}`,
              pin: true,
              pinSpacing: true,
              anticipatePin: 1,
              invalidateOnRefresh: true,
              scrub: 0.35,
              onUpdate: (self) => {
                progressRef.current = self.progress;
              },
            },
          }
        );
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [reducedMotion, webglFailed] }
  );

  const handleWebGLFail = useCallback(() => setWebglFailed(true), []);
  const handleHelixReady = useCallback(() => {
    ensureGsapPlugins();
    ScrollTrigger.refresh();
  }, []);

  const activeTooltip = pinnedInfo ?? hoverInfo;
  const maxTooltipLeft = Math.max(82, stageWidth - 216);

  // Take the latest 12 months for phone/tablet view
  const twelveMonths = data.months.slice(-12);
  const maxMonthGh = Math.max(1, ...twelveMonths.map((m) => m.github ?? 0));
  const maxMonthLc = Math.max(1, ...twelveMonths.map((m) => m.leetcode ?? 0));

  const formatVal = (val: number | null, label: string) =>
    val === null ? `${label}: unavailable` : `${label}: ${val}`;

  const showPlainFallback = reducedMotion || webglFailed;

  return (
    <section id="journey" className="section-block" ref={sectionRef}>
      <ScrollHeading mode="chars">Journey</ScrollHeading>

      <EducationLog />

      <h3 className={styles.activityHead}>Activity</h3>

      <div className={styles.controls}>
        <div
          className={styles.filterGroup}
          role="group"
          aria-label="Activity strand filter"
        >
          <button
            type="button"
            aria-pressed={filter === 'both'}
            className={`${styles.filterBtn} ${
              filter === 'both' ? styles.filterActive : ''
            }`}
            onClick={() => setFilter('both')}
          >
            Both
          </button>
          <button
            type="button"
            aria-pressed={filter === 'github'}
            className={`${styles.filterBtn} ${
              filter === 'github' ? styles.filterActive : ''
            }`}
            onClick={() => setFilter('github')}
          >
            <i className={styles.dotGreen} aria-hidden="true" />
            GitHub
          </button>
          <button
            type="button"
            aria-pressed={filter === 'leetcode'}
            className={`${styles.filterBtn} ${
              filter === 'leetcode' ? styles.filterActive : ''
            }`}
            onClick={() => setFilter('leetcode')}
          >
            <i className={styles.dotRed} aria-hidden="true" />
            LeetCode
          </button>
        </div>

        <a href="#contact" className={styles.skipLink}>
          Skip timeline ↓
        </a>
      </div>

      <div className={styles.statusBar}>
        <span
          className={`${styles.statusNote} ${
            !data.github.available ? styles.statusWarn : ''
          }`}
        >
          <i className={styles.dotGreen} aria-hidden="true" />
          GitHub ({JOURNEY_ACCOUNTS.github}):{' '}
          {data.github.available
            ? `${data.github.total ?? 0} contributions (1y)${
                data.github.cached && data.github.message
                  ? ` · ${data.github.message}`
                  : ''
              }`
            : data.github.message ?? 'unavailable'}
        </span>
        <span
          className={`${styles.statusNote} ${
            !data.leetcode.available ? styles.statusWarn : ''
          }`}
        >
          <i className={styles.dotRed} aria-hidden="true" />
          LeetCode ({JOURNEY_ACCOUNTS.leetcode}):{' '}
          {data.leetcode.available
            ? `${data.leetcode.total ?? 0} submissions (1y)${
                data.leetcode.cached && data.leetcode.message
                  ? ` · ${data.leetcode.message}`
                  : ''
              }`
            : data.leetcode.message ?? 'unavailable'}
        </span>
      </div>

      {showPlainFallback ? (
        <div className={styles.monthGrid}>
          {twelveMonths.map((m) => (
            <div key={m.monthKey} className={styles.monthItem}>
              <strong>{m.label}</strong>
              <div className={styles.ghText}>{formatVal(m.github, 'GH')}</div>
              <div className={styles.lcText}>
                {formatVal(m.leetcode, 'LC')}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* Desktop pinned Three.js Instanced Twin Helix (>= 1100px) */}
          <div className={styles.stage} ref={stageRef}>
            {near && (
              <HelixCanvas
                weeks={data.weeks}
                filter={filter}
                progressRef={progressRef}
                onHoverRung={setHoverInfo}
                onPinRung={setPinnedInfo}
                onReady={handleHelixReady}
                onWebGLFail={handleWebGLFail}
                className={styles.canvas}
              />
            )}

            {/* Horizontal month tick marks along the chronological axis */}
            <div className={styles.monthTicks} aria-hidden="true">
              {twelveMonths.map((m) => (
                <div key={m.monthKey} className={styles.tickRow}>
                  <span className={styles.tickLabel}>{m.label.split(' ')[0]}</span>
                  <span className={styles.tickLine} />
                </div>
              ))}
            </div>

            <div className={styles.axisLabels} aria-hidden="true">
              <span>{data.weeks[0]?.weekStart ?? 'oldest'}</span>
              <span>scroll to rotate · hover or click a dot</span>
              <span>
                {data.weeks[data.weeks.length - 1]?.weekEnd ?? 'latest'}
              </span>
            </div>

            {activeTooltip && (
              <div
                className={`${styles.tooltip} ${
                  pinnedInfo ? styles.tooltipPinned : ''
                }`}
                style={{
                  left: Math.min(Math.max(82, activeTooltip.x + 14), maxTooltipLeft),
                  top: Math.max(12, activeTooltip.y - 16),
                }}
              >
                <div className={styles.tooltipDate}>
                  <span>{activeTooltip.week.label}</span>
                  {pinnedInfo && (
                    <span className={styles.pinnedTag}>PINNED · ESC</span>
                  )}
                </div>
                <div className={styles.tooltipRow}>
                  <span className={styles.ghText}>GitHub commit</span>
                  <strong>
                    {activeTooltip.week.github === null
                      ? 'unavailable'
                      : `${activeTooltip.week.github}`}
                  </strong>
                </div>
                <div className={styles.tooltipRow}>
                  <span className={styles.lcText}>LeetCode submission</span>
                  <strong>
                    {activeTooltip.week.leetcode === null
                      ? 'unavailable'
                      : `${activeTooltip.week.leetcode}`}
                  </strong>
                </div>
              </div>
            )}
          </div>

          {/* Phone & Tablet (< 1100px): 12 monthly rows, inline totals under tapped month */}
          <div
            className={styles.monthlyList}
            aria-label="12-month GitHub and LeetCode activity"
          >
            {twelveMonths.map((m) => {
              const isOpen = expandedMonth === m.monthKey;
              const ghSize =
                m.github === null
                  ? 5
                  : m.github === 0
                  ? 7
                  : Math.round(9 + Math.sqrt(m.github / maxMonthGh) * 11);
              const lcSize =
                m.leetcode === null
                  ? 5
                  : m.leetcode === 0
                  ? 7
                  : Math.round(9 + Math.sqrt(m.leetcode / maxMonthLc) * 11);

              return (
                <div key={m.monthKey} className={styles.monthRowWrap}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    className={`${styles.monthRowBtn} ${
                      isOpen ? styles.monthRowOpen : ''
                    }`}
                    onClick={() =>
                      setExpandedMonth(isOpen ? null : m.monthKey)
                    }
                  >
                    <span className={styles.monthLabel}>{m.label}</span>
                    <span className={styles.monthDots} aria-hidden="true">
                      {filter !== 'leetcode' && (
                        <span className={styles.monthDotTrack}>
                          <span
                            className={styles.monthDot}
                            style={{
                              width: ghSize,
                              height: ghSize,
                              background: '#35f26a',
                              opacity: m.github === null ? 0.25 : 0.92,
                            }}
                          />
                        </span>
                      )}
                      {filter !== 'github' && (
                        <span className={styles.monthDotTrack}>
                          <span
                            className={styles.monthDot}
                            style={{
                              width: lcSize,
                              height: lcSize,
                              background: '#ff2b24',
                              opacity: m.leetcode === null ? 0.25 : 0.92,
                            }}
                          />
                        </span>
                      )}
                    </span>
                    <span className={styles.monthChevron} aria-hidden="true">
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>

                  {isOpen && (
                    <div className={styles.monthDrawer} role="region" aria-label={`${m.label} totals`}>
                      {filter !== 'leetcode' && (
                        <div className={styles.monthDrawerRow}>
                          <span className={styles.ghText}>GitHub contributions</span>
                          <strong>
                            {m.github === null ? 'unavailable' : m.github}
                          </strong>
                        </div>
                      )}
                      {filter !== 'github' && (
                        <div className={styles.monthDrawerRow}>
                          <span className={styles.lcText}>LeetCode submissions</span>
                          <strong>
                            {m.leetcode === null ? 'unavailable' : m.leetcode}
                          </strong>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      <div className="sr-only">
        <h3>Monthly activity totals</h3>
        <ul>
          {data.months.map((m) => (
            <li key={m.monthKey}>
              {m.label}: {formatVal(m.github, 'GitHub contributions')},{' '}
              {formatVal(m.leetcode, 'LeetCode submissions')}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
