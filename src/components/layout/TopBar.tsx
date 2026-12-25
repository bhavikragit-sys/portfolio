'use client';

import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { SITE } from '@/data/site';
import { formatIstClock } from '@/data/status';
import { usePortfolioUi } from '@/components/interactive/ResumeContext';
import styles from './TopBar.module.scss';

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

function clearUrlHash() {
  if (window.location.hash) {
    window.history.replaceState(
      null,
      '',
      window.location.pathname + window.location.search
    );
  }
}

export function TopBar() {
  const { activeSection, setActiveSection, closeProject, closePalette } =
    usePortfolioUi();
  const [clock, setClock] = useState('--:--');
  const [scrolled, setScrolled] = useState(false);
  const pulseBusyRef = useRef(false);
  const pulseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (pulseTimerRef.current !== null) {
        window.clearTimeout(pulseTimerRef.current);
      }
    };
  }, []);

  const handleSoftReload = useCallback(() => {
    if (pulseBusyRef.current) return;
    pulseBusyRef.current = true;

    closeProject();
    closePalette();
    clearUrlHash();

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });

    if (calm) {
      pulseBusyRef.current = false;
      return;
    }

    const mainEl = document.querySelector<HTMLElement>('main.layout-main');
    if (mainEl) {
      mainEl.classList.remove('soft-refresh-pulse');
      void mainEl.offsetWidth;
      mainEl.classList.add('soft-refresh-pulse');
    }

    pulseTimerRef.current = window.setTimeout(() => {
      mainEl?.classList.remove('soft-refresh-pulse');
      pulseBusyRef.current = false;
      pulseTimerRef.current = null;
    }, 420);
  }, [closeProject, closePalette]);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 20);
      if (y < 40) clearUrlHash();
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const updateTime = () => {
      setClock(formatIstClock(new Date()));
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
      { rootMargin: '-30% 0px -60%' }
    );
    sections.forEach((sec) => io.observe(sec));
    return () => io.disconnect();
  }, [setActiveSection]);

  return (
    <header
      className={`${styles.header} ${scrolled ? styles.headerScrolled : ''}`}
    >
      {/* Mobile/tablet (< 1100px): fluid pixelated portrait acts as a soft reload/home button */}
      <button
        type="button"
        className={styles.mobileAvatar}
        aria-label="Reload view"
        onClick={handleSoftReload}
      >
        <PortraitCanvas />
      </button>

      {/* Inline comma-separated nav links (both mobile and desktop) */}
      <nav aria-label="Primary sections" className={styles.nav}>
        {SITE.nav.map((item, idx) => (
          <Fragment key={item.id}>
            <a
              href={`#${item.id}`}
              className={
                activeSection === item.id ? styles.navActive : undefined
              }
              onClick={item.id === 'home' ? clearUrlHash : undefined}
            >
              {item.label}
            </a>
            {idx < SITE.nav.length - 1 && (
              <span className={styles.navComma} aria-hidden="true">
                ,{' '}
              </span>
            )}
          </Fragment>
        ))}
      </nav>

      {/* Desktop-only green availability link */}
      <a href="#contact" className={styles.availabilityLink}>
        Open to internships &amp; collabs
      </a>

      {/* Location + live IST clock (stacked on mobile, inline on desktop) */}
      <div className={styles.metaRight}>
        <span className={styles.location}>{SITE.location}</span>
        <time className={styles.clock} suppressHydrationWarning>
          {clock}
        </time>
      </div>
    </header>
  );
}
