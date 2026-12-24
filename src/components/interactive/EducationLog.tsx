'use client';

import { useRef } from 'react';
import { CERTIFICATES, EDUCATION_ENTRIES } from '@/data/education';
import { ensureGsapPlugins, gsap, useGSAP } from '@/lib/motion/gsap';
import { MOTION_DURATION, MOTION_EASE } from '@/lib/motion/tokens';
import styles from './EducationLog.module.scss';

export function EducationLog() {
  const wrapRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      ensureGsapPlugins();
      const wrap = wrapRef.current;
      if (!wrap) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Draw vertical git-log line smoothly on scroll (no pinning)
        gsap.fromTo(
          '[data-edu-rail]',
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: wrap,
              start: 'top 82%',
              end: 'bottom 58%',
              scrub: 0.4,
            },
          }
        );

        // Fade up each entry once; gsap.from ensures text stays readable without JS
        gsap.from('[data-edu-entry]', {
          y: 18,
          opacity: 0,
          duration: MOTION_DURATION.reveal,
          stagger: 0.12,
          ease: MOTION_EASE.out,
          clearProps: 'opacity,y',
          scrollTrigger: {
            trigger: wrap,
            start: 'top 80%',
            once: true,
          },
        });
      });

      return () => mm.revert();
    },
    { scope: wrapRef }
  );

  return (
    <div className={styles.eduBlock} ref={wrapRef}>
      <h3 className={styles.subHeading}>Education</h3>

      <ol className={styles.gitLog}>
        <div className={styles.rail} aria-hidden="true">
          <div className={styles.railFill} data-edu-rail />
        </div>

        {EDUCATION_ENTRIES.map((entry) => (
          <li key={entry.id} className={styles.entry} data-edu-entry>
            <span
              className={`${styles.dot} ${
                entry.current ? styles.dotCurrent : ''
              }`}
              aria-hidden="true"
            />
            <span className={styles.periodRow}>
              <time className={styles.period}>{entry.period}</time>
              {entry.current && (
                <span className={styles.currentTag}>current</span>
              )}
            </span>
            <span className={styles.qualification}>{entry.qualification}</span>
            <span className={styles.institution}>{entry.institution}</span>
          </li>
        ))}
      </ol>

      {CERTIFICATES.length > 0 && (
        <div className={styles.certs}>
          <strong>Certificates</strong>
          {CERTIFICATES.map((cert) => (
            <span key={cert.id} className={styles.certItem}>
              {cert.issuer}: {cert.title}
              {cert.dateLabel ? ` (${cert.dateLabel})` : ''}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
