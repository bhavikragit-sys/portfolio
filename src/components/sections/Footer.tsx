'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { SITE } from '@/data/site';
import { Magnetic } from '@/components/interactive/Magnetic';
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

      <span className={styles.left}>
        <span className={styles.statusDot} aria-hidden="true" />
        <span>
          {SITE.location} · © {SITE.copyrightYear} {SITE.fullName}
        </span>
      </span>

      <span className={styles.right}>
        <span className={styles.avail}>Open to internships &amp; collabs</span>
        <Magnetic strength={0.25}>
          <a href="#home" className={styles.topBtn}>
            TOP ↑
          </a>
        </Magnetic>
      </span>
    </footer>
  );
}
