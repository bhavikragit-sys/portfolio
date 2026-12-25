'use client';

import { useId } from 'react';
import { SITE } from '@/data/site';
import styles from './ResumeStamp.module.scss';

interface ResumeStampProps {
  className?: string;
  shouldSuppressClick?: () => boolean;
}

export function ResumeStamp({
  className = '',
  shouldSuppressClick,
}: ResumeStampProps) {
  const pathId = useId();

  return (
    <a
      href={SITE.resumeUrl}
      download={SITE.resumeFileName}
      draggable={false}
      className={`${styles.stamp} ${className}`.trim()}
      aria-label={SITE.stamp.ariaLabel}
      onDragStart={(e) => e.preventDefault()}
      onClick={(e) => {
        if (shouldSuppressClick?.()) {
          e.preventDefault();
        }
      }}
    >
      <svg viewBox="0 0 128 128" aria-hidden="true">
        <defs>
          <path id={pathId} d="M64 14a50 50 0 1 1-.1 0" />
        </defs>
        <g fill="none" stroke="currentColor">
          <circle cx="64" cy="64" r="62" strokeWidth="2" />
          <circle cx="64" cy="64" r="38" />
        </g>
        <g className={styles.spinRing}>
          <text>
            <textPath href={`#${pathId}`} textLength="310">
              {SITE.stamp.ringText}
            </textPath>
          </text>
        </g>
        <text x="64" y="69" textAnchor="middle" className={styles.centerLabel}>
          {SITE.stamp.centerText}
        </text>
      </svg>
    </a>
  );
}
