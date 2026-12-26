'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import type Lenis from 'lenis';
import { usePortfolioUi } from '@/components/interactive/ResumeContext';
import { PLAYGROUND_GAMES, readBestScore, type GameId } from './types';
import { isSfxMuted, setSfxMuted, unlockSfx } from './sfx';
import styles from './PlaygroundModal.module.scss';

const StellarGame = dynamic(
  () => import('./StellarGame').then((m) => m.StellarGame),
  { ssr: false }
);
const StackDropGame = dynamic(
  () => import('./StackDropGame').then((m) => m.StackDropGame),
  { ssr: false }
);
const RaceTypeGame = dynamic(
  () => import('./RaceTypeGame').then((m) => m.RaceTypeGame),
  { ssr: false }
);

function GameThumb({ id }: { id: GameId }) {
  if (id === 'stellar') {
    return (
      <svg viewBox="0 0 11 8" shapeRendering="crispEdges" aria-hidden="true">
        <path
          fill="#ff2b24"
          d="M2 0h1v1H2zM8 0h1v1H8zM3 1h1v1H3zM7 1h1v1H7zM2 2h7v1H2zM1 3h2v1H1zM4 3h3v1H4zM8 3h2v1H8zM0 4h11v1H0zM0 5h1v1H0zM2 5h7v1H2zM10 5h1v1h-1zM0 6h1v1H0zM2 6h1v1H2zM8 6h1v1H8zM10 6h1v1h-1zM3 7h2v1H3zM6 7h2v1H6z"
        />
      </svg>
    );
  }
  if (id === 'stack') {
    return (
      <svg viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="1" y="9" width="10" height="2" fill="#ece9e1" />
        <rect x="2" y="6" width="8" height="2" fill="#8d8a84" />
        <rect x="3" y="3" width="6" height="2" fill="#35f26a" />
        <rect x="9" y="4" width="2" height="1" fill="#ff2b24" />
        <rect x="10" y="6" width="1" height="2" fill="#ff2b24" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="1" y="2" width="10" height="1" fill="#ece9e1" />
      <rect x="1" y="5" width="6" height="1" fill="#35f26a" />
      <rect x="8" y="5" width="3" height="1" fill="#8d8a84" />
      <rect x="1" y="8" width="4" height="1" fill="#35f26a" />
      <rect x="6" y="8" width="2" height="1" fill="#ff2b24" />
      <rect x="5" y="10" width="2" height="1" fill="#ff2b24" />
    </svg>
  );
}

export function PlaygroundModal() {
  const { playgroundOpen, closePlayground } = usePortfolioUi();
  const [activeGame, setActiveGame] = useState<GameId | null>(null);
  const [muted, setMuted] = useState(false);
  const [hideTypingGame, setHideTypingGame] = useState(false);
  const [bestScores, setBestScores] = useState<Record<GameId, number>>({
    stellar: 0,
    stack: 0,
    type: 0,
  });

  // Hide RACE.TYPE on mobile/touch viewports (keyboard-only game)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px), (pointer: coarse)');
    const sync = () => setHideTypingGame(mq.matches);
    const t = window.setTimeout(sync, 0);
    mq.addEventListener('change', sync);
    return () => {
      window.clearTimeout(t);
      mq.removeEventListener('change', sync);
    };
  }, []);

  // Lock background scroll, pause Lenis, and restore exact scrollY + focus on close
  const triggerRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!playgroundOpen) return;
    triggerRef.current = document.activeElement as HTMLElement | null;
    const savedY = window.scrollY;
    const lenis = (window as Window & { __lenis?: Lenis }).__lenis;
    lenis?.stop();

    const prevOverflow = document.body.style.overflow;
    const prevPos = document.body.style.position;
    const prevTop = document.body.style.top;
    const prevWidth = document.body.style.width;
    document.body.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.top = `-${savedY}px`;
    document.body.style.width = '100%';

    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.position = prevPos;
      document.body.style.top = prevTop;
      document.body.style.width = prevWidth;
      window.scrollTo({ top: savedY, behavior: 'instant' });
      const activeLenis = (window as Window & { __lenis?: Lenis }).__lenis;
      activeLenis?.scrollTo(savedY, { immediate: true, force: true });
      activeLenis?.start();
      triggerRef.current?.focus({ preventScroll: true });
    };
  }, [playgroundOpen]);

  // Refresh high scores & mute preference whenever opening modal or returning to menu
  useEffect(() => {
    if (!playgroundOpen) return;
    const t = window.setTimeout(() => {
      setMuted(isSfxMuted());
      setBestScores({
        stellar: readBestScore('stellar'),
        stack: readBestScore('stack'),
        type: readBestScore('type'),
      });
    }, 0);
    return () => window.clearTimeout(t);
  }, [playgroundOpen, activeGame]);

  // Escape returns to menu inside a game, or closes modal from menu
  useEffect(() => {
    if (!playgroundOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (activeGame) {
          setActiveGame(null);
        } else {
          closePlayground();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [playgroundOpen, activeGame, closePlayground]);

  const handleBestChange = useCallback((id: GameId, score: number) => {
    setBestScores((prev) =>
      score > prev[id] ? { ...prev, [id]: score } : prev
    );
  }, []);

  const handleStellarBest = useCallback((s: number) => handleBestChange('stellar', s), [handleBestChange]);
  const handleStackBest = useCallback((s: number) => handleBestChange('stack', s), [handleBestChange]);
  const handleTypeBest = useCallback((s: number) => handleBestChange('type', s), [handleBestChange]);

  if (!playgroundOpen) return null;

  const activeMeta = activeGame
    ? PLAYGROUND_GAMES.find((g) => g.id === activeGame) ?? null
    : null;

  const handleClose = () => {
    setActiveGame(null);
    closePlayground();
  };

  return (
    <div
      className={styles.backdrop}
      data-no-cursor-trail="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="playground-modal-title"
      >
        <span className={`${styles.handle} ${styles.hTL}`} aria-hidden="true" />
        <span className={`${styles.handle} ${styles.hTR}`} aria-hidden="true" />
        <span className={`${styles.handle} ${styles.hBL}`} aria-hidden="true" />
        <span className={`${styles.handle} ${styles.hBR}`} aria-hidden="true" />

        <div className={styles.topBar}>
          <div className={styles.topLeft}>
            {activeGame && (
              <button
                type="button"
                className={styles.topBtn}
                onClick={() => setActiveGame(null)}
              >
                ← MENU
              </button>
            )}
            <span id="playground-modal-title" className={styles.fileTag}>
              <i className={styles.fileDot} aria-hidden="true" />
              {activeMeta ? activeMeta.file : 'playground.sys'}
            </span>
          </div>

          <div className={styles.topLeft}>
            <button
              type="button"
              className={styles.topBtn}
              aria-pressed={!muted}
              onClick={() => {
                const next = !muted;
                setMuted(next);
                setSfxMuted(next);
                if (!next) unlockSfx();
              }}
            >
              SFX [{muted ? 'OFF' : 'ON'}]
            </button>
            <button
              type="button"
              className={styles.topBtn}
              onClick={handleClose}
            >
              CLOSE [ESC]
            </button>
          </div>
        </div>

        <div className={styles.body}>
          {!activeGame ? (
            <div className={styles.menuList}>
              {PLAYGROUND_GAMES.filter(
                (game) => !(hideTypingGame && game.id === 'type')
              ).map((game) => (
                <div key={game.id} className={styles.menuRow}>
                  <div className={styles.thumb}>
                    <GameThumb id={game.id} />
                  </div>

                  <div className={styles.rowInfo}>
                    <div className={styles.rowTitleLine}>
                      <span className={styles.rowTitle}>{game.title}</span>
                      <span className={styles.bestBadge}>
                        BEST {String(bestScores[game.id]).padStart(4, '0')}
                      </span>
                    </div>
                    <p className={styles.rowDesc}>{game.desc}</p>
                  </div>

                  <button
                    type="button"
                    className={styles.playBtn}
                    onClick={() => setActiveGame(game.id)}
                  >
                    PLAY
                  </button>
                </div>
              ))}
            </div>
          ) : activeGame === 'stellar' ? (
            <StellarGame onBestChange={handleStellarBest} />
          ) : activeGame === 'stack' ? (
            <StackDropGame onBestChange={handleStackBest} />
          ) : (
            <RaceTypeGame onBestChange={handleTypeBest} />
          )}
        </div>
      </div>
    </div>
  );
}
