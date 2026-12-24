'use client';

import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { INITIAL_STATUS } from '@/data/status';
import { MOTION_EASE } from '@/lib/motion/tokens';
import { useCompanion } from './CompanionContext';
import styles from './StatusPill.module.scss';

export function StatusPill() {
  const {
    bubble,
    mood,
    tourStep,
    tourTotal,
    nextTourStep,
    stopTour,
    emit,
  } = useCompanion();
  const prefersReducedMotion = useReducedMotion();
  const [typedLen, setTypedLen] = useState(0);

  const fullText = bubble?.text ?? '';

  // Typewriter reveal for companion speech lines (instant under reduced motion)
  useEffect(() => {
    if (!bubble) {
      const t = window.setTimeout(() => setTypedLen(0), 0);
      return () => window.clearTimeout(t);
    }

    if (prefersReducedMotion) {
      const t = window.setTimeout(() => setTypedLen(fullText.length), 0);
      return () => window.clearTimeout(t);
    }

    const startTimer = window.setTimeout(() => setTypedLen(0), 0);
    const interval = window.setInterval(() => {
      setTypedLen((prev) => {
        if (prev >= fullText.length) {
          window.clearInterval(interval);
          return prev;
        }
        return prev + 2;
      });
    }, 22);

    return () => {
      window.clearTimeout(startTimer);
      window.clearInterval(interval);
    };
  }, [bubble, fullText, prefersReducedMotion]);

  const isTouring = tourStep >= 0;
  const isHappy = mood === 'happy';
  const displayText = bubble
    ? prefersReducedMotion
      ? fullText
      : fullText.slice(0, typedLen)
    : INITIAL_STATUS.label;

  return (
    <div className={styles.bubbleWrap}>
      <motion.button
        type="button"
        className={`${styles.pill} ${isHappy ? styles.pillCheer : ''} ${
          bubble ? styles.pillSpeaking : ''
        }`}
        aria-live={bubble?.requested ? 'polite' : 'off'}
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.96 }}
        transition={MOTION_EASE.springUi}
        onClick={() => emit({ type: 'working_on' })}
        data-intro="pill"
      >
        <span className={styles.line}>
          &gt;_ {displayText}
        </span>
        {!bubble && (
          <span className={styles.hint}>{INITIAL_STATUS.hint}</span>
        )}
      </motion.button>

      {isTouring && (
        <div className={styles.tourControls}>
          <button type="button" onClick={nextTourStep} className={styles.tourBtn}>
            {tourStep + 1 >= tourTotal ? 'Finish' : 'Next →'}
          </button>
          <button type="button" onClick={stopTour} className={styles.tourSkip}>
            Skip
          </button>
        </div>
      )}
    </div>
  );
}
