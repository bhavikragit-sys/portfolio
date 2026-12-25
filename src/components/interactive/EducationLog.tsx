'use client';

import { useRef } from 'react';
import { ensureGsapPlugins, gsap, useGSAP } from '@/lib/motion/gsap';
import { MOTION_EASE } from '@/lib/motion/tokens';
import styles from './EducationLog.module.scss';

interface EduModule {
  id: string;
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

export function EducationLog() {
  const wrapRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      ensureGsapPlugins();
      const wrap = wrapRef.current;
      if (!wrap) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Draw orthogonal SVG connector paths cleanly on scroll
        const paths = wrap.querySelectorAll<SVGPathElement>('[data-edu-path]');
        paths.forEach((p) => {
          const len = p.getTotalLength();
          gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
        });

        gsap.to('[data-edu-path]', {
          strokeDashoffset: 0,
          ease: 'none',
          stagger: 0.2,
          scrollTrigger: {
            trigger: wrap,
            start: 'top 82%',
            end: 'bottom 58%',
            scrub: 0.35,
          },
        });

        gsap.from('[data-edu-card]', {
          y: 14,
          opacity: 0,
          duration: 0.4,
          stagger: 0.08,
          ease: MOTION_EASE.out,
          clearProps: 'opacity,y',
          scrollTrigger: {
            trigger: wrap,
            start: 'top 80%',
            once: true,
          },
        });
      });

      return () => mm.revert();
    },
    { scope: wrapRef }
  );

  return (
    <div className={styles.eduBlock} ref={wrapRef}>
      <h3 className={styles.subHeading}>Education</h3>

      <div className={styles.canvas}>
        {/* Subtle 1px orthogonal SVG connectors drawn on scroll (desktop only) */}
        <svg
          className={styles.connectors}
          viewBox="0 0 860 360"
          preserveAspectRatio="none"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M 380 86 L 442 86 L 442 152 L 468 152"
            stroke="rgba(236, 233, 225, 0.26)"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
            data-edu-path
          />
          <path
            d="M 468 202 L 418 202 L 418 278 L 350 278"
            stroke="rgba(236, 233, 225, 0.22)"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
            data-edu-path
          />
        </svg>

        <ol className={styles.cardList}>
          {EDU_MODULES.map((mod) => (
            <li
              key={mod.id}
              className={`${styles.card} ${styles[mod.cardClass]}`}
              data-edu-card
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
          ))}
        </ol>
      </div>
    </div>
  );
}
