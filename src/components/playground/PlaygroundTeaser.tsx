'use client';

import { usePortfolioUi } from '@/components/interactive/ResumeContext';
import styles from './PlaygroundTeaser.module.scss';

export function PlaygroundTeaser() {
  const { openPlayground } = usePortfolioUi();

  return (
    <button
      type="button"
      className={styles.strip}
      onClick={openPlayground}
      aria-label="Open arcade mini-games"
    >
      <span className={styles.left}>
        <svg
          viewBox="0 0 14 16"
          width="21"
          height="24"
          shapeRendering="crispEdges"
          aria-hidden="true"
          className={styles.icon}
        >
          <rect x="2" y="0" width="10" height="1" fill="#6b6b6b" />
          <rect x="1" y="1" width="12" height="3" fill="#6b6b6b" />
          <rect x="2" y="1" width="10" height="2" fill="#1f1f1f" />
          <rect x="3" y="2" width="4" height="1" fill="#ece9e1" />
          <rect x="8" y="2" width="2" height="1" fill="#ff2b24" />
          <rect x="2" y="4" width="10" height="6" fill="#6b6b6b" />
          <rect x="3" y="5" width="8" height="4" fill="#0a0a0a" />
          <rect x="4" y="6" width="2" height="1" fill="#ece9e1" />
          <rect x="8" y="7" width="1" height="1" fill="#6b6b6b" />
          <rect x="1" y="10" width="12" height="2" fill="#ece9e1" />
          <rect x="3" y="10" width="1" height="1" fill="#0a0a0a" />
          <rect x="4" y="9" width="1" height="1" fill="#ff2b24" />
          <rect x="9" y="10" width="1" height="1" fill="#ff2b24" />
          <rect x="11" y="10" width="1" height="1" fill="#6b6b6b" />
          <rect x="2" y="12" width="10" height="4" fill="#6b6b6b" />
          <rect x="3" y="12" width="8" height="3" fill="#171717" />
          <rect x="6" y="13" width="2" height="2" fill="#2c2c2c" />
        </svg>
        <span className={styles.copy}>
          <span className={styles.label}>ARCADE.SYS</span>
          <span className={styles.text}>
            Play with CAT, BOT &amp; BUN.
          </span>
        </span>
      </span>

      <span className={styles.openTag}>OPEN →</span>
    </button>
  );
}
