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
          height: '168px',
          background: 'transparent',
        }}
      />
    ),
  }
);

function CornerHandles() {
  return (
    <>
      <span className={`${styles.handle} ${styles.hTL}`} aria-hidden="true" />
      <span className={`${styles.handle} ${styles.hTR}`} aria-hidden="true" />
      <span className={`${styles.handle} ${styles.hBL}`} aria-hidden="true" />
      <span className={`${styles.handle} ${styles.hBR}`} aria-hidden="true" />
    </>
  );
}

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
        <CornerHandles />
        <span className={styles.tab}>PET.SYS</span>

        <div className={styles.copy}>
          <span>Dot-matrix Cat, Robot, Bunny &amp; Horse.</span>
        </div>

        <button
          type="button"
          className={styles.playBtn}
          aria-expanded={opened}
          onClick={() => setOpened((v) => !v)}
        >
          {opened ? 'HIDE' : 'PLAY'}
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
