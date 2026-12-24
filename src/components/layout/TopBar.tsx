'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SITE } from '@/data/site';
import { formatIstClock, getIstHour, getNagpurMood } from '@/data/status';
import { MOTION_EASE } from '@/lib/motion/tokens';
import { ensureGsapPlugins, gsap } from '@/lib/motion/gsap';
import { usePortfolioUi } from '@/components/interactive/ResumeContext';
import styles from './TopBar.module.scss';

export function TopBar() {
  const { activeSection, setActiveSection, openPalette } =
    usePortfolioUi();
  const [desktopMenuOpen, setDesktopMenuOpen] = useState(false);
  const [fullMenuOpen, setFullMenuOpen] = useState(false);
  const [clock, setClock] = useState('--:--');
  const [mood, setMood] = useState('Nagpur, IST');
  const [scrollY, setScrollY] = useState(0);
  const pathRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  const activeIdx = Math.max(
    0,
    SITE.nav.findIndex((item) => item.id === activeSection)
  );
  const countLabel = `${String(activeIdx + 1).padStart(2, '0')}/${String(
    SITE.nav.length
  ).padStart(2, '0')}`;

  useEffect(() => {
    const onScroll = () => setScrollY(Math.round(window.scrollY));
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const bar = progressRef.current;
    if (!bar) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    ensureGsapPlugins();

    const tween = gsap.to(bar, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: {
        start: 0,
        end: 'max',
        scrub: 0.15,
      },
    });

    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, []);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setClock(formatIstClock(now));
      setMood(getNagpurMood(getIstHour(now)));
    };
    updateTime();
    const timer = window.setInterval(updateTime, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const sections = document.querySelectorAll<HTMLElement>('main section[id]');
    if (sections.length === 0) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.target.id) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: '-35% 0px -55%' }
    );
    sections.forEach((sec) => io.observe(sec));
    return () => io.disconnect();
  }, [setActiveSection]);

  useEffect(() => {
    if (!desktopMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!pathRef.current?.contains(e.target as Node)) {
        setDesktopMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDesktopMenuOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [desktopMenuOpen]);

  // Scroll lock for full-screen mobile/tablet menu
  useEffect(() => {
    if (!fullMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [fullMenuOpen]);

  return (
    <>
      <header className={styles.header}>
        {/* Desktop path + dropdown (>= 1100px) */}
        <div className={`${styles.path} ${styles.desktopOnly}`} ref={pathRef}>
          <button
            type="button"
            className={styles.menuBtn}
            aria-expanded={desktopMenuOpen}
            aria-controls="section-dropdown"
            onClick={() => setDesktopMenuOpen((v) => !v)}
          >
            ~ / <span>{activeSection}</span>
            <span className={styles.sectionCount} aria-hidden="true">
              {countLabel}
            </span>
          </button>

          <AnimatePresence>
            {desktopMenuOpen && (
              <motion.nav
                id="section-dropdown"
                aria-label="Sections"
                className={styles.nav}
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={MOTION_EASE.springUi}
              >
                {SITE.nav.map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className={
                      activeSection === item.id ? styles.navActive : undefined
                    }
                    onClick={() => setDesktopMenuOpen(false)}
                  >
                    {item.label}
                  </a>
                ))}
              </motion.nav>
            )}
          </AnimatePresence>
        </div>

        {/* Phone / Tablet path + Menu button (< 1100px, NO Ctrl+K, NO clock) */}
        <div className={`${styles.path} ${styles.mobileOnly}`}>
          <span className={styles.mobilePath}>~ / {activeSection}</span>
        </div>
        <button
          type="button"
          className={`${styles.mobileMenuBtn} ${styles.mobileOnly}`}
          aria-expanded={fullMenuOpen}
          aria-controls="fullscreen-menu"
          onClick={() => setFullMenuOpen(true)}
        >
          Menu
        </button>

        {/* Desktop-only telemetry, Ctrl+K, mood & clock */}
        <span className={`${styles.coord} ${styles.desktopOnly}`} aria-hidden="true">
          Y:{String(scrollY).padStart(4, '0')}
        </span>
        <button
          type="button"
          className={`${styles.cmdBtn} ${styles.desktopOnly}`}
          onClick={openPalette}
          aria-label="Open command palette"
        >
          Ctrl+K
        </button>
        <span className={`${styles.mood} ${styles.desktopOnly}`} suppressHydrationWarning>
          {mood}
        </span>
        <time className={`${styles.clock} ${styles.desktopOnly}`} suppressHydrationWarning>
          {clock}
        </time>

        <div className={styles.progressTrack} aria-hidden="true">
          <div ref={progressRef} className={styles.progressBar} />
        </div>
      </header>

      {/* Full-screen mobile/tablet navigation overlay */}
      <AnimatePresence>
        {fullMenuOpen && (
          <motion.div
            id="fullscreen-menu"
            className={styles.fullMenu}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
          >
            <div className={styles.fullMenuTop}>
              <span>~ / navigation</span>
              <button
                type="button"
                className={styles.fullCloseBtn}
                onClick={() => setFullMenuOpen(false)}
              >
                Close ✕
              </button>
            </div>

            <nav className={styles.fullNav} aria-label="Primary sections">
              {SITE.nav.map((item, idx) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className={
                    activeSection === item.id ? styles.fullNavActive : undefined
                  }
                  onClick={() => setFullMenuOpen(false)}
                >
                  {item.label}
                  <span>0{idx + 1}</span>
                </a>
              ))}
              <a
                href={SITE.resumeUrl}
                download={SITE.resumeFileName}
                onClick={() => setFullMenuOpen(false)}
              >
                Resume
                <span>PDF</span>
              </a>
            </nav>

            <div className={styles.fullSocials}>
              <a
                href={SITE.links.github}
                target="_blank"
                rel="noopener noreferrer"
              >
                GitHub ↗
              </a>
              <a
                href={SITE.links.linkedin}
                target="_blank"
                rel="noopener noreferrer"
              >
                LinkedIn ↗
              </a>
              <a
                href={SITE.links.leetcode}
                target="_blank"
                rel="noopener noreferrer"
              >
                LeetCode ↗
              </a>
              <a href={`mailto:${SITE.email}`}>Email</a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
