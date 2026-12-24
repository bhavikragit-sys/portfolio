'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { INITIAL_STATUS, STATUS_ITEMS } from '@/data/status';
import { MOTION_EASE } from '@/lib/motion/tokens';
import styles from './StatusPill.module.scss';

export function StatusPill() {
  const [index, setIndex] = useState<number>(-1);

  const label =
    index < 0
      ? INITIAL_STATUS.label
      : (STATUS_ITEMS[index % STATUS_ITEMS.length] ?? INITIAL_STATUS.label);
  const hint = index < 0 ? INITIAL_STATUS.hint : INITIAL_STATUS.nextHint;

  return (
    <motion.button
      type="button"
      className={styles.pill}
      aria-live="polite"
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.96 }}
      transition={MOTION_EASE.springUi}
      onClick={() => setIndex((prev) => prev + 1)}
      data-intro="pill"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={label}
          className={styles.line}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.16 }}
        >
          &gt;_ {label}
        </motion.span>
      </AnimatePresence>
      <span className={styles.hint}>{hint}</span>
    </motion.button>
  );
}
