'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { usePortfolioUi } from '@/components/interactive/ResumeContext';

const GridCursor = dynamic(
  () =>
    import('@/components/interactive/GridCursor').then((mod) => mod.GridCursor),
  { ssr: false }
);

const SmoothScroll = dynamic(
  () =>
    import('@/components/layout/SmoothScroll').then((mod) => mod.SmoothScroll),
  { ssr: false }
);

const ProjectModal = dynamic(
  () =>
    import('@/components/interactive/ProjectModal').then(
      (mod) => mod.ProjectModal
    ),
  { ssr: false }
);

const CommandPalette = dynamic(
  () =>
    import('@/components/interactive/CommandPalette').then(
      (mod) => mod.CommandPalette
    ),
  { ssr: false }
);

const PlaygroundModal = dynamic(
  () =>
    import('@/components/playground/PlaygroundModal').then(
      (mod) => mod.PlaygroundModal
    ),
  { ssr: false }
);

/**
 * Splits non-critical overlays and desktop-only enhancers out of the initial
 * mobile JS bundle so first paint stays fast with zero visual changes.
 */
export function ClientOverlays() {
  const { selectedProjectSlug, paletteOpen, playgroundOpen, togglePalette } =
    usePortfolioUi();
  const [hasFinePointer, setHasFinePointer] = useState(false);
  const [modalEverOpened, setModalEverOpened] = useState(false);
  const [paletteEverOpened, setPaletteEverOpened] = useState(false);
  const [playgroundEverOpened, setPlaygroundEverOpened] = useState(false);

  useEffect(() => {
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    if (canHover && !isCoarse) {
      const t = window.setTimeout(() => setHasFinePointer(true), 0);
      return () => window.clearTimeout(t);
    }
  }, []);

  // Global Cmd/Ctrl+K shortcut loads CommandPalette chunk on demand
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteEverOpened(true);
        togglePalette();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [togglePalette]);

  useEffect(() => {
    if (selectedProjectSlug) {
      const t = window.setTimeout(() => setModalEverOpened(true), 0);
      return () => window.clearTimeout(t);
    }
  }, [selectedProjectSlug]);

  useEffect(() => {
    if (paletteOpen) {
      const t = window.setTimeout(() => setPaletteEverOpened(true), 0);
      return () => window.clearTimeout(t);
    }
  }, [paletteOpen]);

  useEffect(() => {
    if (playgroundOpen) {
      const t = window.setTimeout(() => setPlaygroundEverOpened(true), 0);
      return () => window.clearTimeout(t);
    }
  }, [playgroundOpen]);

  return (
    <>
      {hasFinePointer && (
        <>
          <GridCursor />
          <SmoothScroll />
        </>
      )}
      {(modalEverOpened || selectedProjectSlug) && <ProjectModal />}
      {(paletteEverOpened || paletteOpen) && <CommandPalette />}
      {(playgroundEverOpened || playgroundOpen) && <PlaygroundModal />}
    </>
  );
}
