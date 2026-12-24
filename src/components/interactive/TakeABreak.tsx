'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { useIsDesktop } from '@/lib/motion/useIsDesktop';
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
 * Mobile & tablet (< 1100px) game block below About.
 * On desktop (>= 1100px), the console lives inside the Hero desk companion column
 * so only one `#dot-console` instance ever mounts.
 */
export function TakeABreak() {
  const isDesktop = useIsDesktop();
  const [opened, setOpened] = useState(false);

  if (isDesktop) return null;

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

      {opened && (
        <div className={styles.consoleArea}>
          <DotMatrixConsole />
        </div>
      )}
    </div>
  );
}
