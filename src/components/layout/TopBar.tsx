'use client';

import { Fragment, useEffect, useState } from 'react';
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

export function TopBar() {
  const { activeSection, setActiveSection } = usePortfolioUi();
  const [clock, setClock] = useState('--:--');
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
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
      {/* Mobile/tablet (< 1100px): fluid pixelated portrait in place of the reference logo */}
      <div className={styles.mobileAvatar}>
        <PortraitCanvas />
      </div>

      {/* Inline comma-separated nav links (both mobile and desktop) */}
      <nav aria-label="Primary sections" className={styles.nav}>
        {SITE.nav.map((item, idx) => (
          <Fragment key={item.id}>
            <a
              href={`#${item.id}`}
              className={
                activeSection === item.id ? styles.navActive : undefined
              }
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
