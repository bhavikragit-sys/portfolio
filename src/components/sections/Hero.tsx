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
          aria-label="Open arcade"
        >
          <svg
            viewBox="0 0 14 16"
            width="24"
            height="28"
            shapeRendering="crispEdges"
            aria-hidden="true"
            className={styles.playgroundIcon}
          >
            {/* Muted cabinet shell */}
            <rect x="2" y="0" width="10" height="1" fill="#6b6b6b" />
            <rect x="1" y="1" width="12" height="3" fill="#6b6b6b" />
            <rect x="2" y="1" width="10" height="2" fill="#1f1f1f" />
            {/* Subtle marquee accent */}
            <rect x="3" y="2" width="4" height="1" fill="#ece9e1" />
            <rect x="8" y="2" width="2" height="1" fill="#ff2b24" />
            {/* Screen bezel */}
            <rect x="2" y="4" width="10" height="6" fill="#6b6b6b" />
            <rect x="3" y="5" width="8" height="4" fill="#0a0a0a" />
            <rect x="4" y="6" width="2" height="1" fill="#ece9e1" />
            <rect x="8" y="7" width="1" height="1" fill="#6b6b6b" />
            {/* Control deck */}
            <rect x="1" y="10" width="12" height="2" fill="#ece9e1" />
            <rect x="3" y="10" width="1" height="1" fill="#0a0a0a" />
            <rect x="4" y="9" width="1" height="1" fill="#ff2b24" />
            <rect x="9" y="10" width="1" height="1" fill="#ff2b24" />
            <rect x="11" y="10" width="1" height="1" fill="#6b6b6b" />
            {/* Base */}
            <rect x="2" y="12" width="10" height="4" fill="#6b6b6b" />
            <rect x="3" y="12" width="8" height="3" fill="#171717" />
            <rect x="6" y="13" width="2" height="2" fill="#2c2c2c" />
          </svg>
          <span className={styles.playgroundLabel}>
            <i className={styles.playgroundDot} aria-hidden="true" />
            arcade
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
