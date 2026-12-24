'use client';

import { useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { SITE } from '@/data/site';
import { ResumeStamp } from '@/components/interactive/ResumeStamp';
import { Magnetic } from '@/components/interactive/Magnetic';
import { usePortfolioUi } from '@/components/interactive/ResumeContext';
import { ensureGsapPlugins, gsap, useGSAP } from '@/lib/motion/gsap';
import { MOTION_DURATION, MOTION_EASE } from '@/lib/motion/tokens';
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
  const { loaderDone, markHeroReady } = usePortfolioUi();

  useEffect(() => {
    const timer = window.setTimeout(markHeroReady, 300);
    return () => window.clearTimeout(timer);
  }, [markHeroReady]);

  useGSAP(
    () => {
      if (!loaderDone) return;
      ensureGsapPlugins();
      const mm = gsap.matchMedia();

      mm.add('(min-width: 1100px) and (prefers-reduced-motion: no-preference)', () => {
        gsap.from('[data-hero-reveal]', {
          y: 12,
          duration: MOTION_DURATION.reveal,
          stagger: 0.08,
          ease: MOTION_EASE.out,
          clearProps: 'y',
        });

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
    { scope: sectionRef, dependencies: [loaderDone] }
  );

  return (
    <section id="home" className={styles.home} ref={sectionRef}>
      {/* Fixed left rail on desktop (>= 1100px) — plain portrait, red bio, games.
          Hidden on mobile/tablet because the portrait sits in TopBar. */}
      <aside className={styles.sideRail} aria-label="Profile sidebar">
        <div className={styles.railTop}>
          <div className={styles.portraitWrap}>
            <PortraitCanvas />
          </div>

          <div className={styles.redBio}>
            <p>
              Bhavik Ragit is a Computer Science Engineering student at YCCE
              Nagpur (B.Tech, 2025–2029) building full-stack web apps with
              React, Node, Express and MongoDB.
            </p>
            <p>
              Focused on clean UI, Java, data structures &amp; algorithms, and
              practical AI tools—always learning by shipping real projects.
            </p>
          </div>
        </div>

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
              I&apos;m a Computer Science Engineering student at YCCE Nagpur
              who enjoys turning ideas into real, usable products. I build
              full-stack web applications with React, Node, Express, and
              MongoDB—focusing on clean interfaces and thoughtful details.
            </p>
            <p data-hero-reveal>
              Right now my focus is Java, DSA, advanced React, and exploring
              practical AI in web apps.
            </p>
          </div>
        </div>

        <div className={styles.stampCol} data-hero-reveal>
          <div data-hero-parallax="stamp">
            <Magnetic strength={0.22}>
              <ResumeStamp />
            </Magnetic>
          </div>
        </div>
      </div>
    </section>
  );
}
