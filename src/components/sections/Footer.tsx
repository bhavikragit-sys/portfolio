'use client';

import { SITE } from '@/data/site';
import { Magnetic } from '@/components/interactive/Magnetic';
import styles from './Footer.module.scss';

export function Footer() {
  return (
    <footer className={styles.footer}>
      <span className={styles.left}>
        <span className={styles.statusDot} aria-hidden="true" />
        <span>
          {SITE.location}. © {SITE.copyrightYear} {SITE.fullName}
        </span>
      </span>

      <span className={styles.right}>
        <span className={styles.avail}>open to internships &amp; collabs</span>
        <Magnetic strength={0.25}>
          <a href="#home" className={styles.topBtn}>
            top ↑
          </a>
        </Magnetic>
      </span>
    </footer>
  );
}
