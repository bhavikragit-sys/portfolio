'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { usePortfolioUi } from './ResumeContext';
import styles from './MiniCompanion.module.scss';

/**
 * Compact (~72px desktop, 56px mobile) floating desk companion shown bottom-left
 * after scrolling past the Hero first screen. Tap/click returns to the top;
 * dismissible with ×.
 * - On wide desktop (>= 1200px): sits cleanly in the empty left grid margin.
 * - On smaller viewports (< 1200px): shows when scrolling up or cheering/at bottom
 *   so it never covers text or buttons while reading downward.
 * - Always hidden while the mobile virtual keyboard is open.
 */
export function MiniCompanion() {
  const { planeSentCount } = usePortfolioUi();
  const prefersReducedMotion = useReducedMotion();

  const [pastHero, setPastHero] = useState(false);
  const [narrowAllowed, setNarrowAllowed] = useState(true);
  const [dismissed, setDismissed] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [cheering, setCheering] = useState(false);
  const lastCheerRef = useRef(0);
  const lastScrollYRef = useRef(0);

  // Track past-Hero state & scroll direction for narrow screens
  useEffect(() => {
    const check = () => {
      const y = window.scrollY;
      const hero = document.getElementById('home');
      const isPast = hero
        ? hero.getBoundingClientRect().bottom < 160
        : y > window.innerHeight * 0.78;
      setPastHero(isPast);

      const isWide = window.innerWidth >= 1200;
      if (isWide) {
        setNarrowAllowed(true);
      } else {
        const delta = y - lastScrollYRef.current;
        const nearBottom =
          y + window.innerHeight >= document.documentElement.scrollHeight - 120;
        if (nearBottom || delta < -6) {
          setNarrowAllowed(true);
        } else if (delta > 6) {
          setNarrowAllowed(false);
        }
      }
      lastScrollYRef.current = y;
    };

    check();
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    return () => {
      window.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
    };
  }, []);

  // Hide while the mobile virtual keyboard is open
  useEffect(() => {
    const vv = window.visualViewport;
    const isNarrow = () => window.innerWidth < 1100;

    const checkViewport = () => {
      if (!isNarrow()) {
        setKeyboardOpen(false);
        return;
      }
      if (vv) {
        setKeyboardOpen(vv.height < window.innerHeight * 0.78);
      }
    };

    const onFocusIn = (e: FocusEvent) => {
      if (!isNarrow()) return;
      const t = e.target;
      if (
        t instanceof HTMLInputElement ||
        t instanceof HTMLTextAreaElement ||
        (t instanceof HTMLElement && t.isContentEditable)
      ) {
        setKeyboardOpen(true);
      }
    };

    const onFocusOut = () => {
      window.setTimeout(checkViewport, 120);
    };

    vv?.addEventListener('resize', checkViewport);
    window.addEventListener('focusin', onFocusIn);
    window.addEventListener('focusout', onFocusOut);
    return () => {
      vv?.removeEventListener('resize', checkViewport);
      window.removeEventListener('focusin', onFocusIn);
      window.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  // Brief "Got it!" cheer when a contact message saves successfully
  useEffect(() => {
    if (planeSentCount > 0 && planeSentCount !== lastCheerRef.current) {
      lastCheerRef.current = planeSentCount;
      const tStart = window.setTimeout(() => {
        setNarrowAllowed(true);
        setCheering(true);
      }, 0);
      const tEnd = window.setTimeout(() => setCheering(false), 3200);
      return () => {
        window.clearTimeout(tStart);
        window.clearTimeout(tEnd);
      };
    }
  }, [planeSentCount]);

  const visible = pastHero && (narrowAllowed || cheering) && !dismissed && !keyboardOpen;

  const handleBackToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className={styles.dock}
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.9 }}
          animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.9 }}
          transition={{ duration: prefersReducedMotion ? 0.1 : 0.22 }}
          aria-label="Desk companion shortcut"
        >
          <AnimatePresence>
            {cheering && (
              <motion.span
                className={styles.cheerTag}
                role="status"
                aria-live="polite"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
              >
                Got it!
              </motion.span>
            )}
          </AnimatePresence>

          <button
            type="button"
            className={`${styles.avatarBtn} ${cheering ? styles.avatarCheer : ''}`}
            onClick={handleBackToTop}
            aria-label="Back to top"
            title="Back to top"
          >
            <Image
              src="/portrait.webp"
              alt=""
              width={72}
              height={85}
              sizes="72px"
              className={styles.avatarImg}
            />
            <span className={styles.topCue} aria-hidden="true">
              ↑
            </span>
          </button>

          <button
            type="button"
            className={styles.dismissBtn}
            onClick={() => setDismissed(true)}
            aria-label="Dismiss desk companion"
            title="Dismiss"
          >
            ×
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
