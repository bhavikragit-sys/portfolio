'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { SITE } from '@/data/site';
import { MOTION_DURATION, MOTION_EASE } from '@/lib/motion/tokens';
import { ensureGsapPlugins, gsap, useGSAP } from '@/lib/motion/gsap';
import { ResumeStamp } from './ResumeStamp';
import { usePortfolioUi } from './ResumeContext';
import { useContactSend } from './ContactSendContext';
import styles from './ContactBoard.module.scss';

type PieceId = 'gh' | 'in' | 'lc' | 'mail' | 'rs' | 'call' | 'plane';

export function ContactBoard() {
  const { planeSentCount, markEmailCopied } = usePortfolioUi();
  const {
    deskRef,
    planeNoteRef,
    cardVisible,
    stampVisible,
    deskShakeKey,
    cardUnfoldKey,
    stampSlamKey,
  } = useContactSend();
  const stageRef = useRef<HTMLDivElement>(null);
  const zRef = useRef(1);
  const movedMapRef = useRef<Record<string, boolean>>({});
  const downPosRef = useRef<Record<string, { x: number; y: number }>>({});
  const [copyLabel, setCopyLabel] = useState('Copy address');
  const [resetTick, setResetTick] = useState(0);
  const [isDesktop, setIsDesktop] = useState(false);
  const [ghosts, setGhosts] = useState<
    Record<string, { left: number; top: number; width: number; height: number }>
  >({});

  // Enable free dragging strictly on desktop (>= 1100px); phones & tablets get clean stacked cards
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

  const bringToFront = useCallback((el: HTMLElement) => {
    zRef.current += 1;
    el.style.zIndex = String(zRef.current);
  }, []);

  const handleCopy = useCallback(async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(SITE.email);
      } else {
        throw new Error('Clipboard API unavailable');
      }
      setCopyLabel('COPIED · OK');
      markEmailCopied();
      window.setTimeout(() => setCopyLabel('Copy address'), 1850);
    } catch {
      // Fallback for non-HTTPS local/LAN contexts (e.g. testing on mobile Wi-Fi)
      try {
        const ta = document.createElement('textarea');
        ta.value = SITE.email;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        setCopyLabel(ok ? 'COPIED · OK' : 'Select address above');
        if (ok) {
          markEmailCopied();
          window.setTimeout(() => setCopyLabel('Copy address'), 1850);
        }
      } catch {
        setCopyLabel('Select address above');
      }
    }
  }, [markEmailCopied]);

  const { contextSafe } = useGSAP(
    () => {
      ensureGsapPlugins();
      const stage = stageRef.current;
      if (!stage) return;

      const mm = gsap.matchMedia();
      mm.add('(min-width: 1100px) and (prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '[data-board-shell]',
          { rotateX: 7, y: 28, scale: 0.98, transformPerspective: 1200 },
          {
            rotateX: 0,
            y: 0,
            scale: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: stage,
              start: 'top 92%',
              end: 'top 46%',
              scrub: 0.5,
            },
          }
        );

        gsap.from('[data-board-piece]', {
          y: -18,
          opacity: 0,
          duration: 0.42,
          stagger: 0.055,
          ease: 'back.out(1.4)',
          clearProps: 'opacity,y',
          scrollTrigger: {
            trigger: stage,
            start: 'top 78%',
            once: true,
          },
        });
      });

      return () => mm.revert();
    },
    { scope: stageRef }
  );

  const handleTidy = (buttonEl: HTMLButtonElement) => {
    const board = buttonEl.parentElement;
    if (!board) return;
    movedMapRef.current = {};
    setGhosts({});
    setResetTick((t) => t + 1);

    const pieces = board.querySelectorAll<HTMLElement>('[data-board-piece]');
    pieces.forEach((el) => {
      el.style.zIndex = '';
    });

    const pulseBoard = contextSafe(() => {
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        gsap.fromTo(
          board,
          { scale: 0.992 },
          {
            scale: 1,
            duration: MOTION_DURATION.tidy,
            ease: MOTION_EASE.elasticTidy,
            clearProps: 'scale',
          }
        );
      }
    });
    pulseBoard();
  };

  const handlePiecePointerDown = (
    id: PieceId,
    e: React.PointerEvent<HTMLElement>
  ) => {
    if (!isDesktop) return;
    movedMapRef.current[id] = false;
    downPosRef.current[id] = { x: e.clientX, y: e.clientY };
    bringToFront(e.currentTarget);
  };

  const handlePiecePointerMove = (
    id: PieceId,
    e: React.PointerEvent<HTMLElement>
  ) => {
    if (!isDesktop || movedMapRef.current[id]) return;
    if (e.buttons === 0 && e.pointerType === 'mouse') return;
    const start = downPosRef.current[id];
    if (!start) return;
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 5) {
      movedMapRef.current[id] = true;
    }
  };

  const handlePieceDragStart = (id: PieceId) => () => {
    movedMapRef.current[id] = true;
    document.body.style.userSelect = 'none';
  };

  const handlePieceDragEnd = (id: PieceId) => (
    e: MouseEvent | TouchEvent | PointerEvent
  ) => {
    document.body.style.userSelect = '';
    // Keep flag true through the synchronous post-mouseup click event
    if (movedMapRef.current[id]) {
      window.setTimeout(() => {
        movedMapRef.current[id] = false;
      }, 220);
    }

    if (!isDesktop) return;
    const el =
      (e.target instanceof Element
        ? e.target.closest<HTMLElement>(`[data-board-piece="${id}"]`)
        : null) ??
      stageRef.current?.querySelector<HTMLElement>(`[data-board-piece="${id}"]`);
    if (!el) return;

    // Show subtle 1px dashed ghost outline at home slot until "Tidy the desk"
    setGhosts((prev) =>
      prev[id]
        ? prev
        : {
            ...prev,
            [id]: {
              left: el.offsetLeft,
              top: el.offsetTop,
              width: el.offsetWidth,
              height: el.offsetHeight,
            },
          }
    );

    // Snap resting transform offset to exact 18px cutting-mat grid multiples
    const rawTransform = getComputedStyle(el).transform;
    if (rawTransform && rawTransform !== 'none') {
      try {
        const m = new DOMMatrix(rawTransform);
        const snapX = Math.round(m.m41 / 18) * 18;
        const snapY = Math.round(m.m42 / 18) * 18;
        gsap.to(el, {
          x: snapX,
          y: snapY,
          duration: 0.14,
          ease: 'power2.out',
        });
      } catch {
        // ignore if DOMMatrix unavailable
      }
    }
  };

  const guardClickCapture = (id: PieceId) => (e: React.MouseEvent<HTMLElement>) => {
    if (isDesktop && movedMapRef.current[id]) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const tidyTransition = (idx: number) =>
    resetTick > 0
      ? { type: 'spring' as const, stiffness: 380, damping: 28, delay: idx * 0.06 }
      : MOTION_EASE.springDrag;

  return (
    <div className={styles.boardStage} ref={stageRef}>
      <div
        ref={deskRef}
        key={`board-shake-${deskShakeKey}`}
        className={`${styles.board} ${
          deskShakeKey > 0 ? styles.boardShake : ''
        }`}
        id="board"
        data-board-shell
      >
        {isDesktop &&
          Object.entries(ghosts).map(([gid, g]) => (
            <div
              key={`ghost-${gid}`}
              className={styles.ghostSlot}
              aria-hidden="true"
              style={{
                left: g.left,
                top: g.top,
                width: g.width,
                height: g.height,
              }}
            />
          ))}
        <motion.a
          key={`gh-${resetTick}`}
          className={`${styles.item} ${styles.gh}`}
          href={SITE.links.github}
          target="_blank"
          rel="noopener noreferrer"
          drag={isDesktop}
          dragMomentum={false}
          dragElastic={0.12}
          whileDrag={isDesktop ? { scale: 1.03, filter: 'drop-shadow(0 18px 24px rgba(0,0,0,0.42))' } : undefined}
          animate={isDesktop ? { x: 0, y: 0, rotate: 0 } : undefined}
          transition={tidyTransition(0)}
          onPointerDown={(e) => handlePiecePointerDown('gh', e)}
          onPointerMove={(e) => handlePiecePointerMove('gh', e)}
          onDragStart={handlePieceDragStart('gh')}
          onDragEnd={handlePieceDragEnd('gh')}
          onClickCapture={guardClickCapture('gh')}
          data-board-piece="gh"
        >
          <small>code lives here</small>
          GitHub
          <small>{SITE.links.githubHandle}</small>
        </motion.a>

        <motion.a
          key={`in-${resetTick}`}
          className={`${styles.item} ${styles.inPost}`}
          href={SITE.links.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          drag={isDesktop}
          dragMomentum={false}
          dragElastic={0.12}
          whileDrag={isDesktop ? { scale: 1.03, filter: 'drop-shadow(0 18px 24px rgba(0,0,0,0.42))' } : undefined}
          animate={isDesktop ? { x: 0, y: 0, rotate: 0 } : undefined}
          transition={tidyTransition(1)}
          onPointerDown={(e) => handlePiecePointerDown('in', e)}
          onPointerMove={(e) => handlePiecePointerMove('in', e)}
          onDragStart={handlePieceDragStart('in')}
          onDragEnd={handlePieceDragEnd('in')}
          onClickCapture={guardClickCapture('in')}
          data-board-piece="in"
        >
          <span>Connect on LinkedIn</span>
          <b>in</b>
        </motion.a>

        <motion.a
          key={`lc-${resetTick}`}
          className={`${styles.item} ${styles.lc}`}
          href={SITE.links.leetcode}
          target="_blank"
          rel="noopener noreferrer"
          drag={isDesktop}
          dragMomentum={false}
          dragElastic={0.12}
          whileDrag={isDesktop ? { scale: 1.03, filter: 'drop-shadow(0 18px 24px rgba(0,0,0,0.42))' } : undefined}
          animate={isDesktop ? { x: 0, y: 0, rotate: 3 } : undefined}
          transition={tidyTransition(2)}
          onPointerDown={(e) => handlePiecePointerDown('lc', e)}
          onPointerMove={(e) => handlePiecePointerMove('lc', e)}
          onDragStart={handlePieceDragStart('lc')}
          onDragEnd={handlePieceDragEnd('lc')}
          onClickCapture={guardClickCapture('lc')}
          data-board-piece="lc"
        >
          <pre>{SITE.contact.codeSnippet}</pre>
          LeetCode, {SITE.links.leetcodeHandle}
        </motion.a>

        <motion.div
          key={`mail-${resetTick}`}
          className={`${styles.item} ${styles.mail}`}
          drag={isDesktop}
          dragMomentum={false}
          dragElastic={0.12}
          whileDrag={isDesktop ? { scale: 1.03, filter: 'drop-shadow(0 18px 24px rgba(0,0,0,0.42))' } : undefined}
          animate={isDesktop ? { x: 0, y: 0, rotate: -2 } : undefined}
          transition={tidyTransition(3)}
          onPointerDown={(e) => {
            if (!isDesktop) return;
            const target = e.target as HTMLElement;
            if (target.closest('button, a')) return;
            movedMapRef.current.mail = false;
            downPosRef.current.mail = { x: e.clientX, y: e.clientY };
            bringToFront(e.currentTarget);
          }}
          onPointerMove={(e) => handlePiecePointerMove('mail', e)}
          onDragStart={handlePieceDragStart('mail')}
          onDragEnd={handlePieceDragEnd('mail')}
          onClickCapture={guardClickCapture('mail')}
          data-board-piece="mail"
        >
          Leave an email for {SITE.firstName}
          <strong>
            <a
              href={`mailto:${SITE.email}?subject=${encodeURIComponent(SITE.emailSubject)}`}
              onPointerDown={(e) => e.stopPropagation()}
            >
              {SITE.email}
            </a>
          </strong>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => void handleCopy()}
          >
            {copyLabel}
          </button>
        </motion.div>

        <motion.div
          key={`rs-${resetTick}`}
          className={`${styles.item} ${styles.rs}`}
          drag={isDesktop}
          dragMomentum={false}
          dragElastic={0.12}
          whileDrag={isDesktop ? { scale: 1.03, filter: 'drop-shadow(0 18px 24px rgba(0,0,0,0.42))' } : undefined}
          animate={isDesktop ? { x: 0, y: 0, rotate: 0 } : undefined}
          transition={tidyTransition(4)}
          onPointerDown={(e) => handlePiecePointerDown('rs', e)}
          onPointerMove={(e) => handlePiecePointerMove('rs', e)}
          onDragStart={handlePieceDragStart('rs')}
          onDragEnd={handlePieceDragEnd('rs')}
          onClickCapture={guardClickCapture('rs')}
          data-board-piece="rs"
        >
          <ResumeStamp
            shouldSuppressClick={() =>
              isDesktop && Boolean(movedMapRef.current.rs)
            }
          />
        </motion.div>

        <motion.a
          key={`call-${resetTick}`}
          className={`${styles.item} ${styles.call}`}
          href={`mailto:${SITE.email}?subject=${encodeURIComponent(SITE.emailSubject)}`}
          drag={isDesktop}
          dragMomentum={false}
          dragElastic={0.12}
          whileDrag={isDesktop ? { scale: 1.03, filter: 'drop-shadow(0 18px 24px rgba(0,0,0,0.42))' } : undefined}
          animate={isDesktop ? { x: 0, y: 0, rotate: 0 } : undefined}
          transition={tidyTransition(5)}
          onPointerDown={(e) => handlePiecePointerDown('call', e)}
          onPointerMove={(e) => handlePiecePointerMove('call', e)}
          onDragStart={handlePieceDragStart('call')}
          onDragEnd={handlePieceDragEnd('call')}
          onClickCapture={guardClickCapture('call')}
          data-board-piece="call"
        >
          EMAIL ME
        </motion.a>

        {(planeSentCount > 0 || cardVisible) && (
          <motion.div
            ref={planeNoteRef}
            key={`plane-${planeSentCount}-${cardUnfoldKey}-${resetTick}`}
            className={`${styles.item} ${styles.planeNote} ${
              cardUnfoldKey > 0 ? styles.planeNoteUnfold : ''
            }`}
            drag={isDesktop}
            dragMomentum={false}
            dragElastic={0.12}
            whileDrag={isDesktop ? { scale: 1.05 } : undefined}
            initial={cardUnfoldKey > 0 ? false : { y: 24, opacity: 0 }}
            animate={
              isDesktop
                ? { x: 0, y: 0, scale: 1, rotate: -6, opacity: 1 }
                : { x: 0, y: 0, opacity: 1 }
            }
            transition={MOTION_EASE.springDrag}
            onPointerDown={(e) => handlePiecePointerDown('plane', e)}
            onDragStart={handlePieceDragStart('plane')}
            onDragEnd={handlePieceDragEnd('plane')}
            data-board-piece="plane"
          >
            <svg viewBox="0 0 32 32" width="22" height="22" fill="none" aria-hidden="true">
              <path d="M29 5L3 15L14 18L29 5Z" fill="#141414" />
              <path d="M29 5L17 28L14 18L29 5Z" fill="#ff2b24" />
            </svg>
            <span>
              Note received
              <small>
                {planeSentCount <= 1
                  ? '1 plane on desk'
                  : `${planeSentCount} planes on desk`}
              </small>
            </span>
            {stampVisible && (
              <span
                key={`stamp-${stampSlamKey}`}
                className={`${styles.deliveredStamp} ${
                  stampSlamKey > 0 ? styles.deliveredStampSlam : ''
                }`}
              >
                DELIVERED
              </span>
            )}
          </motion.div>
        )}

        {/* Translucent architect's drafting ruler */}
        <motion.div
          key={`ruler-${resetTick}`}
          className={`${styles.item} ${styles.ruler}`}
          aria-hidden="true"
          drag={isDesktop}
          dragMomentum={false}
          dragElastic={0.12}
          whileDrag={isDesktop ? { scale: 1.03, filter: 'drop-shadow(0 14px 20px rgba(0,0,0,0.38))' } : undefined}
          animate={isDesktop ? { x: 0, y: 0, rotate: -4 } : undefined}
          transition={tidyTransition(6)}
          onPointerDown={(e) => handlePiecePointerDown('plane', e)}
          data-board-piece="ruler"
        >
          <span>18px · GRID</span>
          <em>0 · 2 · 4 · 6 · 8 · 10 · 12</em>
        </motion.div>

        <motion.button
          type="button"
          className={styles.tidy}
          whileTap={{ scale: 0.94 }}
          onClick={(e) => handleTidy(e.currentTarget)}
        >
          Tidy the desk
        </motion.button>
      </div>
    </div>
  );
}
