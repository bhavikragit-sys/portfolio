'use client';

import { useEffect, useState } from 'react';

export function useIdleMount(timeoutMs = 1500): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    let idleId: number | undefined;

    const trigger = () => {
      if (!cancelled) setReady(true);
    };

    const schedule = () => {
      const win = window as Window & {
        requestIdleCallback?: (
          cb: () => void,
          opts?: { timeout: number }
        ) => number;
        cancelIdleCallback?: (id: number) => void;
      };

      if (typeof win.requestIdleCallback === 'function') {
        idleId = win.requestIdleCallback(trigger, { timeout: timeoutMs });
      } else {
        timer = window.setTimeout(trigger, Math.min(timeoutMs, 600));
      }
    };

    // Wait for window load so heavy chunks never compete with initial paint / LCP
    if (document.readyState === 'complete') {
      schedule();
    } else {
      window.addEventListener('load', schedule, { once: true });
    }

    // Immediate mount on first user interaction
    const onInteract = () => trigger();
    window.addEventListener('pointerdown', onInteract, { once: true, passive: true });
    window.addEventListener('scroll', onInteract, { once: true, passive: true });

    return () => {
      cancelled = true;
      window.removeEventListener('load', schedule);
      window.removeEventListener('pointerdown', onInteract);
      window.removeEventListener('scroll', onInteract);
      if (timer !== undefined) window.clearTimeout(timer);
      if (idleId !== undefined) {
        const win = window as Window & { cancelIdleCallback?: (id: number) => void };
        win.cancelIdleCallback?.(idleId);
      }
    };
  }, [timeoutMs]);

  return ready;
}
