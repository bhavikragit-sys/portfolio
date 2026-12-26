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
      aria-label="Open playground mini-games"
    >
      <span className={styles.left}>
        <svg
          viewBox="0 0 11 8"
          width="24"
          height="18"
          shapeRendering="crispEdges"
          aria-hidden="true"
          className={styles.icon}
        >
          <path
            fill="currentColor"
            d="M2 0h1v1H2zM8 0h1v1H8zM3 1h1v1H3zM7 1h1v1H7zM2 2h7v1H2zM1 3h2v1H1zM4 3h3v1H4zM8 3h2v1H8zM0 4h11v1H0zM0 5h1v1H0zM2 5h7v1H2zM10 5h1v1h-1zM0 6h1v1H0zM2 6h1v1H2zM8 6h1v1H8zM10 6h1v1h-1zM3 7h2v1H3zM6 7h2v1H6z"
          />
          <rect x="3" y="3" width="1" height="1" fill="#ff2b24" />
          <rect x="7" y="3" width="1" height="1" fill="#ff2b24" />
        </svg>
        <span className={styles.copy}>
          <span className={styles.label}>PLAYGROUND.SYS</span>
          <span className={styles.text}>
            Wanna play? Three quick arcade builds.
          </span>
        </span>
      </span>

      <span className={styles.openTag}>OPEN →</span>
    </button>
  );
}
