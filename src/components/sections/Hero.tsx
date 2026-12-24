'use client';

import { useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { SITE } from '@/data/site';
import { ResumeStamp } from '@/components/interactive/ResumeStamp';
import { StatusPill } from '@/components/interactive/StatusPill';
import { Magnetic } from '@/components/interactive/Magnetic';
import { usePortfolioUi } from '@/components/interactive/ResumeContext';
import { ensureGsapPlugins, gsap, useGSAP } from '@/lib/motion/gsap';
import { revealHeadingText } from '@/lib/motion/anime';
import { useIdleMount } from '@/lib/motion/idle';
import { useIsDesktop } from '@/lib/motion/useIsDesktop';
import { MOTION_DURATION, MOTION_EASE } from '@/lib/motion/tokens';
import styles from './Hero.module.scss';

const PortraitCanvas = dynamic(
  () =>
    import('@/components/interactive/PortraitCanvas').then(
      (mod) => mod.PortraitCanvas
    ),
  {
    ssr: false,
    loading: () => (
      <div style={{ width: '100%', aspectRatio: '452 / 532' }}>
        <Image
          src="/portrait.webp"
          alt="Portrait of Bhavik"
          width={452}
          height={532}
          loading="eager"
          sizes="(max-width: 767px) 96px, (max-width: 1099px) 124px, 216px"
          style={{
            width: '100%',
            height: 'auto',
            display: 'block',
            opacity: 0.78,
            filter: 'grayscale(1) contrast(1.1)',
          }}
        />
      </div>
    ),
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
          maxWidth: '226px',
          height: '188px',
          background: '#0b0b0b',
          border: '1px solid rgba(255,255,255,0.14)',
          borderRadius: '6px',
        }}
      />
    ),
  }
);

const HeroOrbCanvas = dynamic(
  () =>
    import('@/components/interactive/HeroOrbCanvas').then(
      (mod) => mod.HeroOrbCanvas
    ),
  {
    ssr: false,
    loading: () => (
      <div
        aria-hidden="true"
        style={{
          width: '100%',
          height: '100%',
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <svg viewBox="0 0 320 320" width="220" height="220" style={{ opacity: 0.45 }}>
          <circle
            cx="160"
            cy="160"
            r="112"
            fill="none"
            stroke="#ece9e1"
            strokeWidth="1"
            strokeDasharray="2 7"
          />
          <circle cx="160" cy="48" r="3" fill="#ff2b24" />
        </svg>
      </div>
    ),
  }
);

export function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { loaderDone, markHeroReady } = usePortfolioUi();
  const isDesktop = useIsDesktop();
  const mountOrb = useIdleMount(1200);
  const mountPortrait = useIdleMount(900);

  useEffect(() => {
    const timer = window.setTimeout(markHeroReady, 450);
    return () => window.clearTimeout(timer);
  }, [markHeroReady]);

  useGSAP(
    () => {
      if (!loaderDone) return;
      ensureGsapPlugins();
      const mm = gsap.matchMedia();

      mm.add('(min-width: 1100px) and (prefers-reduced-motion: no-preference)', () => {
        gsap.from('[data-hero-reveal]', {
          y: 14,
          duration: MOTION_DURATION.reveal,
          stagger: 0.08,
          ease: MOTION_EASE.out,
          clearProps: 'y',
        });

        gsap.to('[data-hero-parallax="intro"]', {
          y: -36,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.4,
          },
        });

        gsap.to('[data-hero-parallax="stamp"]', {
          y: -64,
          rotation: 95,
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

  useEffect(() => {
    if (!loaderDone || !headingRef.current) return;
    if (window.innerWidth < 1100) return;
    let revert: (() => void) | undefined;
    let active = true;

    void revealHeadingText(headingRef.current, 'chars').then((fn) => {
      if (!active) {
        fn?.();
        return;
      }
      revert = fn;
    });

    return () => {
      active = false;
      revert?.();
    };
  }, [loaderDone]);

  return (
    <section id="home" className={styles.home} ref={sectionRef}>
      {/* Left column (desktop): Desk companion + speech bubble + games;
          Mobile/tablet: compact portrait beside greeting */}
      <div className={styles.leftCol}>
        <div className={styles.identityRow}>
          <div className={styles.companionWrap}>
            <div className={styles.portraitSlot}>
              {mountPortrait ? (
                <PortraitCanvas className={styles.face} />
              ) : (
                <div style={{ width: '100%', aspectRatio: '452 / 532' }}>
                  <Image
                    src="/portrait.webp"
                    alt="Portrait of Bhavik"
                    width={452}
                    height={532}
                    loading="eager"
                    sizes="(max-width: 767px) 96px, (max-width: 1099px) 124px, 216px"
                    style={{
                      width: '100%',
                      height: 'auto',
                      display: 'block',
                      opacity: 0.78,
                      filter: 'grayscale(1) contrast(1.1)',
                    }}
                  />
                </div>
              )}
            </div>
            <span className={styles.desktopHint} aria-hidden="true">
              move across me
            </span>
          </div>

          {!isDesktop && (
            <h1 ref={headingRef} className={styles.greeting}>
              {SITE.hero.greeting}
            </h1>
          )}
        </div>

        {/* Desktop speech bubble sits right under the companion portrait */}
        {isDesktop && (
          <div className={styles.desktopCompanionStack}>
            <StatusPill />
            <div className={styles.consoleSlot}>
              <DotMatrixConsole />
            </div>
          </div>
        )}

        {/* Mobile/tablet intro copy + CTAs + pill remain directly in reading order */}
        {!isDesktop && (
          <>
            <div className={styles.introCopy}>
              {SITE.hero.paragraphs.map((text) => (
                <p key={text}>{text}</p>
              ))}
            </div>

            <div className={styles.ctaRow}>
              <a href="#projects" className={styles.primaryBtn}>
                Projects
              </a>
              <a
                href={SITE.resumeUrl}
                download={SITE.resumeFileName}
                className={styles.secondaryBtn}
              >
                Resume
              </a>
            </div>

            <div className={styles.pillSlot}>
              <StatusPill />
            </div>
          </>
        )}
      </div>

      {/* Middle column (desktop only): Intro */}
      {isDesktop && (
        <div className={styles.introCol} data-hero-parallax="intro">
          <h1 ref={headingRef} className={styles.desktopGreeting} data-hero-reveal>
            {SITE.hero.greeting}
          </h1>
          <div className={styles.introCopy}>
            {SITE.hero.paragraphs.map((text) => (
              <p key={text} data-hero-reveal>
                {text}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Right column: 3D orb stage */}
      <div className={styles.stage} data-hero-reveal>
        <div className={styles.orbitRing} aria-hidden="true" />
        <span className={`${styles.corner} ${styles.tl}`} aria-hidden="true" />
        <span className={`${styles.corner} ${styles.tr}`} aria-hidden="true" />
        <span className={`${styles.corner} ${styles.bl}`} aria-hidden="true" />
        {mountOrb ? (
          <HeroOrbCanvas className={styles.orb} onReady={markHeroReady} />
        ) : (
          <div
            aria-hidden="true"
            style={{
              width: '100%',
              height: '100%',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <svg viewBox="0 0 320 320" width="220" height="220" style={{ opacity: 0.45 }}>
              <circle
                cx="160"
                cy="160"
                r="112"
                fill="none"
                stroke="#ece9e1"
                strokeWidth="1"
                strokeDasharray="2 7"
              />
              <circle cx="160" cy="48" r="3" fill="#ff2b24" />
            </svg>
          </div>
        )}
        <div data-hero-parallax="stamp" className={styles.stampPos}>
          <Magnetic strength={0.22}>
            <ResumeStamp />
          </Magnetic>
        </div>
        <span className={styles.caption}>drag to turn, tap to reshape</span>
      </div>
    </section>
  );
}
