'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import type Lenis from 'lenis';
import { PETS, getPetColor, type PetId } from '@/data/pets';
import { usePortfolioUi } from '@/components/interactive/ResumeContext';
import { ARCADE_GAMES, readBestScore, type GameId } from './types';
import { isSfxMuted, setSfxMuted, unlockSfx } from './sfx';
import styles from './ArcadeModal.module.scss';

const TAB_ACCENTS: Record<GameId, { label: string; color: string }> = {
  knock: { label: 'CAT.KNOCK', color: '#f97316' },
  missile: { label: 'BOT.MISSILE', color: '#22d3ee' },
  bun_draw: { label: 'BUN.DRAW', color: '#fda4af' },
};

const CatKnockGame = dynamic(
  () => import('./CatKnockGame').then((m) => m.CatKnockGame),
  { ssr: false }
);
const BotMissileGame = dynamic(
  () => import('./BotMissileGame').then((m) => m.BotMissileGame),
  { ssr: false }
);
const BunDrawGame = dynamic(
  () => import('./BunDrawGame').then((m) => m.BunDrawGame),
  { ssr: false }
);

function PetThumb({ petId }: { petId: PetId }) {
  const frame = PETS[petId].frames.idle[0] ?? [];
  const h = frame.length || 1;
  const w = frame[0]?.length || 1;
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {frame.map((row, r) =>
        [...row].map((ch, c) =>
          ch === '.' ? null : (
            <rect
              key={`${r}-${c}`}
              x={c}
              y={r}
              width={1}
              height={1}
              fill={getPetColor(petId, ch)}
            />
          )
        )
      )}
    </svg>
  );
}

export function ArcadeModal() {
  const { arcadeOpen, closeArcade } = usePortfolioUi();
  const [activeGame, setActiveGame] = useState<GameId | null>(null);
  const [muted, setMuted] = useState(false);
  const [bestScores, setBestScores] = useState<Record<GameId, number>>({
    knock: 0,
    missile: 0,
    bun_draw: 0,
  });

  // Lock background scroll, pause Lenis, and restore exact scrollY + focus on close
  const triggerRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!arcadeOpen) return;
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
  }, [arcadeOpen]);

  // Refresh high scores & mute preference whenever opening modal or returning to menu
  useEffect(() => {
    if (!arcadeOpen) return;
    const t = window.setTimeout(() => {
      setMuted(isSfxMuted());
      setBestScores({
        knock: readBestScore('knock'),
        missile: readBestScore('missile'),
        bun_draw: readBestScore('bun_draw'),
      });
    }, 0);
    return () => window.clearTimeout(t);
  }, [arcadeOpen, activeGame]);

  // Escape returns to menu inside a game, or closes modal from menu
  useEffect(() => {
    if (!arcadeOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (activeGame) {
          setActiveGame(null);
        } else {
          closeArcade();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [arcadeOpen, activeGame, closeArcade]);

  const handleBestChange = useCallback((id: GameId, score: number) => {
    setBestScores((prev) =>
      score > prev[id] ? { ...prev, [id]: score } : prev
    );
  }, []);

  const handleKnockBest = useCallback(
    (s: number) => handleBestChange('knock', s),
    [handleBestChange]
  );
  const handleMissileBest = useCallback(
    (s: number) => handleBestChange('missile', s),
    [handleBestChange]
  );
  const handleBunDrawBest = useCallback(
    (s: number) => handleBestChange('bun_draw', s),
    [handleBestChange]
  );

  if (!arcadeOpen) return null;

  const activeMeta = activeGame
    ? ARCADE_GAMES.find((g) => g.id === activeGame) ?? null
    : null;

  const handleClose = () => {
    setActiveGame(null);
    closeArcade();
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
        aria-labelledby="arcade-modal-title"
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
            <span id="arcade-modal-title" className={styles.fileTag}>
              <i className={styles.fileDot} aria-hidden="true" />
              {activeMeta ? activeMeta.file : 'arcade.sys · 3 pet mini-games'}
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
              CLOSE<span className={styles.escHint}> [ESC]</span>
            </button>
          </div>
        </div>

        <div className={styles.body}>
          {!activeGame ? (
            <div className={styles.menuList}>
              {ARCADE_GAMES.map((game) => {
                const tab = TAB_ACCENTS[game.id];
                return (
                  <div
                    key={game.id}
                    className={styles.menuCard}
                    style={{ '--card-accent': tab.color } as React.CSSProperties}
                  >
                    <span
                      className={styles.cardTab}
                      style={{ backgroundColor: tab.color }}
                    >
                      {tab.label}
                    </span>

                    <div className={styles.cardBody}>
                      <div className={styles.thumb}>
                        <PetThumb
                          petId={
                            game.id === 'knock'
                              ? 'cat'
                              : game.id === 'missile'
                              ? 'bot'
                              : 'bun'
                          }
                        />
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
                        PLAY →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : activeGame === 'knock' ? (
            <CatKnockGame onBestChange={handleKnockBest} />
          ) : activeGame === 'missile' ? (
            <BotMissileGame onBestChange={handleMissileBest} />
          ) : (
            <BunDrawGame onBestChange={handleBunDrawBest} />
          )}
        </div>
      </div>
    </div>
  );
}
