'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import styles from './TakeABreak.module.scss';

const DotMatrixConsole = dynamic(
  () =>
    import('./DotMatrixConsole').then((mod) => mod.DotMatrixConsole),
  {
    ssr: false,
    loading: () => (
      <div
        style={{
          width: '100%',
          maxWidth: '260px',
          height: '188px',
          background: '#0b0b0b',
          border: '1px solid rgba(255,255,255,0.14)',
          borderRadius: '6px',
        }}
      />
    ),
  }
);

/**
 * Single DOM console slot:
 * - On desktop (>= 1100px): automatically visible at the bottom of the fixed 264px left rail
 * - On phone/tablet (< 1100px): compact "Take a break" card below About; loads ONLY when tapped
 */
export function TakeABreak() {
  const [isDesktop, setIsDesktop] = useState(false);
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1100px)');
    const sync = () => setIsDesktop(mq.matches);
    const t = window.setTimeout(sync, 0);
    mq.addEventListener('change', sync);
    return () => {
      window.clearTimeout(t);
      mq.removeEventListener('change', sync);
    };
  }, []);

  const showConsole = isDesktop || opened;

  return (
    <div className={styles.wrap} id="take-a-break">
      <div className={styles.card}>
        <div className={styles.copy}>
          <strong>Take a break</strong>
          <span>Dot-matrix Breakout, Sketchpad &amp; Beat Sequencer.</span>
        </div>
        <button
          type="button"
          className={styles.playBtn}
          aria-expanded={opened}
          onClick={() => setOpened((v) => !v)}
        >
          {opened ? 'Hide' : 'Play'}
        </button>
      </div>

      {showConsole && (
        <div className={styles.consoleArea}>
          <DotMatrixConsole />
        </div>
      )}
    </div>
  );
}
