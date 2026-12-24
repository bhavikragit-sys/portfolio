'use client';

import { useEffect, useState } from 'react';

const DESKTOP_QUERY = '(min-width: 1100px)';

/**
 * Shared SSR-safe desktop breakpoint check matching `$bp-desktop-min: 1100px`.
 * Keeps single DOM mounts for the console between Hero (desktop) and TakeABreak (mobile/tablet).
 */
export function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_QUERY);
    const sync = () => setIsDesktop(mq.matches);
    const t = window.setTimeout(sync, 0);
    mq.addEventListener('change', sync);
    return () => {
      window.clearTimeout(t);
      mq.removeEventListener('change', sync);
    };
  }, []);

  return isDesktop;
}
