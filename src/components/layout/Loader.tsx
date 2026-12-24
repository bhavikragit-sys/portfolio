'use client';

import { useEffect, useRef, useState } from 'react';
import { MOTION_DURATION } from '@/lib/motion/tokens';
import { usePortfolioUi } from '@/components/interactive/ResumeContext';
import styles from './Loader.module.scss';

const SESSION_KEY = 'portfolio_loader_seen';

export function Loader() {
  const { heroReady, markLoaderDone } = usePortfolioUi();
  const [phase, setPhase] = useState<'check' | 'show' | 'leaving' | 'gone'>('check');
  const dismissedRef = useRef(false);

  useEffect(() => {
    const timers: number[] = [];

    const finish = () => {
      if (dismissedRef.current) return;
      dismissedRef.current = true;
      setPhase('leaving');
      timers.push(
        window.setTimeout(() => {
          setPhase('gone');
          markLoaderDone();
        }, 280)
      );
    };

    timers.push(
      window.setTimeout(() => {
        const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        let alreadySeen = false;
        try {
          alreadySeen = window.sessionStorage.getItem(SESSION_KEY) === '1';
        } catch {
          alreadySeen = false;
        }

        if (calm || alreadySeen) {
          dismissedRef.current = true;
          setPhase('gone');
          markLoaderDone();
          return;
        }

        try {
          window.sessionStorage.setItem(SESSION_KEY, '1');
        } catch {
          // ignore storage errors
        }

        setPhase('show');
        const started = performance.now();

        timers.push(window.setTimeout(finish, MOTION_DURATION.loaderMaxMs));

        void document.fonts.ready.then(() => {
          if (performance.now() - started > 300) {
            finish();
          }
        });
      }, 0)
    );

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [markLoaderDone]);

  useEffect(() => {
    if (phase !== 'show' || !heroReady) return;
    const t1 = window.setTimeout(() => {
      if (dismissedRef.current) return;
      dismissedRef.current = true;
      setPhase('leaving');
      window.setTimeout(() => {
        setPhase('gone');
        markLoaderDone();
      }, 280);
    }, 120);
    return () => window.clearTimeout(t1);
  }, [phase, heroReady, markLoaderDone]);

  if (phase === 'check' || phase === 'gone') return null;

  return (
    <div
      className={`${styles.overlay} ${phase === 'leaving' ? styles.leaving : ''}`}
      aria-hidden="true"
    >
      <div className={styles.inner}>
        <span className={styles.dot} />
        <span>loading</span>
      </div>
    </div>
  );
}
