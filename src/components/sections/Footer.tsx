'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { SITE } from '@/data/site';
import styles from './Footer.module.scss';

const FooterPet = dynamic(
  () =>
    import('@/components/interactive/FooterPet').then((mod) => mod.FooterPet),
  { ssr: false }
);

export function Footer() {
  const footerRef = useRef<HTMLElement>(null);
  const [petNear, setPetNear] = useState(false);

  // Lazy-load the mobile footer pet chunk only when scrolling near the footer
  useEffect(() => {
    const el = footerRef.current;
    if (!el || !window.matchMedia('(max-width: 767px)').matches) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setPetNear(true);
          io.disconnect();
        }
      },
      { rootMargin: '240px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <footer ref={footerRef} className={styles.footer}>
      <div className={styles.petTrack}>{petNear && <FooterPet />}</div>

      <div className={styles.meta}>
        <span className={styles.location}>{SITE.location}</span>
        <span className={styles.copy}>
          © {SITE.copyrightYear} {SITE.fullName} · Made with{' '}
          <span className={styles.heart} aria-label="love">
            ♥
          </span>
        </span>
      </div>

      <a href="#home" className={styles.topBtn}>
        ↑ TOP
      </a>
    </footer>
  );
}
