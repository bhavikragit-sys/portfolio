'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { SITE } from '@/data/site';
import { ResumeStamp } from '@/components/interactive/ResumeStamp';
import { usePortfolioUi } from '@/components/interactive/ResumeContext';
import type { PortraitMode } from '@/components/interactive/PortraitCanvas';
import { ensureGsapPlugins, gsap, useGSAP } from '@/lib/motion/gsap';
import styles from './Hero.module.scss';

const PortraitCanvas = dynamic(
  () =>
    import('@/components/interactive/PortraitCanvas').then(
      (mod) => mod.PortraitCanvas
    ),
  {
    ssr: false,
    loading: () => <div style={{ width: '100%', aspectRatio: '452 / 532' }} />,
  }
);

const DotMatrixConsole = dynamic(
  () =>
    import('@/components/interactive/DotMatrixConsole').then(
      (mod) => mod.DotMatrixConsole
    ),
  {
    ssr: false,
    loading: () => (
      <div
        aria-hidden="true"
        style={{
          width: '100%',
          maxWidth: '216px',
          height: '162px',
          background: 'transparent',
        }}
      />
    ),
  }
);

export function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const { markHeroReady, openPlayground } = usePortfolioUi();
  const [portraitMode, setPortraitMode] = useState<PortraitMode>('render');

  useEffect(() => {
    const timer = window.setTimeout(markHeroReady, 120);
    return () => window.clearTimeout(timer);
  }, [markHeroReady]);

  useGSAP(
    () => {
      ensureGsapPlugins();
      const mm = gsap.matchMedia();

      mm.add('(min-width: 1100px) and (prefers-reduced-motion: no-preference)', () => {
        gsap.to('[data-hero-parallax="stamp"]', {
          rotation: 85,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.4,
          },
        });
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section id="home" className={styles.home} ref={sectionRef}>
      {/* Fixed left rail on desktop (>= 1100px) — plain portrait, red bio, games.
          Hidden on mobile/tablet because the portrait sits in TopBar. */}
      <aside className={styles.sideRail} aria-label="Profile sidebar">
        <div className={styles.railTop}>
          <div className={styles.portraitWrap}>
            <PortraitCanvas mode={portraitMode} />
            <div className={styles.modeToggle} role="group" aria-label="Portrait display mode">
              <button
                type="button"
                aria-pressed={portraitMode === 'render'}
                className={portraitMode === 'render' ? styles.modeActive : undefined}
                onClick={() => setPortraitMode('render')}
              >
                RENDER
              </button>
              <span aria-hidden="true">/</span>
              <button
                type="button"
                aria-pressed={portraitMode === 'raw'}
                className={portraitMode === 'raw' ? styles.modeActive : undefined}
                onClick={() => setPortraitMode('raw')}
              >
                RAW
              </button>
            </div>
          </div>

          <div className={styles.redBio}>
            <p>
              Bhavik Ragit is a software developer and computer science student
              based in Nagpur. He builds full-stack web software with a focus on
              clear structure, calm interfaces, and thoughtful interaction
              details.
            </p>
          </div>
        </div>

        <button
          type="button"
          className={styles.playgroundLauncher}
          onClick={openPlayground}
          aria-label="Open playground arcade"
        >
          <svg
            viewBox="0 0 11 8"
            width="28"
            height="28"
            shapeRendering="crispEdges"
            aria-hidden="true"
            className={styles.playgroundIcon}
          >
            <path
              fill="currentColor"
              d="M2 0h1v1H2zM8 0h1v1H8zM3 1h1v1H3zM7 1h1v1H7zM2 2h7v1H2zM1 3h2v1H1zM4 3h3v1H4zM8 3h2v1H8zM0 4h11v1H0zM0 5h1v1H0zM2 5h7v1H2zM10 5h1v1h-1zM0 6h1v1H0zM2 6h1v1H2zM8 6h1v1H8zM10 6h1v1h-1zM3 7h2v1H3zM6 7h2v1H6z"
            />
            <rect x="3" y="3" width="1" height="1" fill="#ff2b24" />
            <rect x="7" y="3" width="1" height="1" fill="#ff2b24" />
          </svg>
          <span className={styles.playgroundLabel}>
            <i className={styles.playgroundDot} aria-hidden="true" />
            playground
          </span>
        </button>

        <div className={styles.railBottom}>
          <DotMatrixConsole />
        </div>
      </aside>

      {/* Main Hero intro — clean Instrument Sans matching both mobile and desktop references */}
      <div className={styles.heroBody}>
        <div className={styles.introCol}>
          <h1 className={styles.greeting} data-hero-reveal>
            {SITE.hero.greeting}
          </h1>
          <div className={styles.introCopy}>
            <p data-hero-reveal>
              I build web applications that aim to stay straightforward under
              the hood and deliberate on screen. Most of my attention goes toward
              clean architecture, readable code, and the small interface
              decisions that make software easier to trust and use. Good
              engineering and good presentation rarely need to be loud.
            </p>
          </div>
        </div>

        <div className={styles.stampCol}>
          <div data-hero-parallax="stamp">
            <ResumeStamp />
          </div>
        </div>
      </div>
    </section>
  );
}
