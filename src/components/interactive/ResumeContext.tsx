'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { SITE } from '@/data/site';

export type ConsoleMode = 'brk' | 'dot' | 'seq';

export interface ProjectOriginRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface PortfolioUiContextValue {
  openResume: () => void;
  selectedProjectSlug: string | null;
  projectOriginRect: ProjectOriginRect | null;
  openProject: (slug: string, origin?: ProjectOriginRect | null) => void;
  closeProject: () => void;
  paletteOpen: boolean;
  openPalette: () => void;
  closePalette: () => void;
  togglePalette: () => void;
  playgroundOpen: boolean;
  openPlayground: () => void;
  closePlayground: () => void;
  consoleMode: ConsoleMode;
  setConsoleMode: (mode: ConsoleMode) => void;
  planeSentCount: number;
  markPlaneSent: () => void;
  emailCopiedCount: number;
  markEmailCopied: () => void;
  loaderDone: boolean;
  markLoaderDone: () => void;
  heroReady: boolean;
  markHeroReady: () => void;
  activeSection: string;
  setActiveSection: (id: string) => void;
}

const PortfolioUiContext = createContext<PortfolioUiContextValue | null>(null);

export function PortfolioUiProvider({ children }: { children: ReactNode }) {
  const [selectedProjectSlug, setSelectedProjectSlug] = useState<string | null>(
    null
  );
  const [projectOriginRect, setProjectOriginRect] =
    useState<ProjectOriginRect | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [playgroundOpen, setPlaygroundOpen] = useState(false);
  const [consoleMode, setConsoleMode] = useState<ConsoleMode>('brk');
  const [planeSentCount, setPlaneSentCount] = useState(0);
  const [emailCopiedCount, setEmailCopiedCount] = useState(0);
  const [loaderDone, setLoaderDone] = useState(false);
  const [heroReady, setHeroReady] = useState(false);
  const [activeSection, setActiveSection] = useState('home');

  const openResume = useCallback(() => {
    const link = document.createElement('a');
    link.href = SITE.resumeUrl;
    link.download = SITE.resumeFileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }, []);
  const openProject = useCallback(
    (slug: string, origin?: ProjectOriginRect | null) => {
      if (origin !== undefined) {
        setProjectOriginRect(origin);
      }
      setSelectedProjectSlug(slug);
    },
    []
  );
  const closeProject = useCallback(() => setSelectedProjectSlug(null), []);
  const openPalette = useCallback(() => setPaletteOpen(true), []);
  const closePalette = useCallback(() => setPaletteOpen(false), []);
  const togglePalette = useCallback(() => setPaletteOpen((v) => !v), []);
  const openPlayground = useCallback(() => setPlaygroundOpen(true), []);
  const closePlayground = useCallback(() => setPlaygroundOpen(false), []);
  const markPlaneSent = useCallback(() => setPlaneSentCount((c) => c + 1), []);
  const markEmailCopied = useCallback(() => setEmailCopiedCount((c) => c + 1), []);
  const markLoaderDone = useCallback(() => setLoaderDone(true), []);
  const markHeroReady = useCallback(() => setHeroReady(true), []);

  const value = useMemo<PortfolioUiContextValue>(
    () => ({
      openResume,
      selectedProjectSlug,
      projectOriginRect,
      openProject,
      closeProject,
      paletteOpen,
      openPalette,
      closePalette,
      togglePalette,
      playgroundOpen,
      openPlayground,
      closePlayground,
      consoleMode,
      setConsoleMode,
      planeSentCount,
      markPlaneSent,
      emailCopiedCount,
      markEmailCopied,
      loaderDone,
      markLoaderDone,
      heroReady,
      markHeroReady,
      activeSection,
      setActiveSection,
    }),
    [
      openResume,
      selectedProjectSlug,
      projectOriginRect,
      openProject,
      closeProject,
      paletteOpen,
      openPalette,
      closePalette,
      togglePalette,
      playgroundOpen,
      openPlayground,
      closePlayground,
      consoleMode,
      planeSentCount,
      markPlaneSent,
      emailCopiedCount,
      markEmailCopied,
      loaderDone,
      markLoaderDone,
      heroReady,
      markHeroReady,
      activeSection,
    ]
  );

  return (
    <PortfolioUiContext.Provider value={value}>
      {children}
    </PortfolioUiContext.Provider>
  );
}

export function usePortfolioUi(): PortfolioUiContextValue {
  const ctx = useContext(PortfolioUiContext);
  if (!ctx) {
    throw new Error('usePortfolioUi must be used inside PortfolioUiProvider');
  }
  return ctx;
}
