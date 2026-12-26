'use client';

import { useEffect } from 'react';
import Lenis from 'lenis';
import { ensureGsapPlugins, ScrollTrigger } from '@/lib/motion/gsap';
import { subscribeToMasterTicker } from '@/lib/motion/ticker';

export function SmoothScroll() {
  useEffect(() => {
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (isTouch || isReduced) return;

    ensureGsapPlugins();

    const lenis = new Lenis({
      autoRaf: false,
      anchors: true,
      lerp: 0.085,
      wheelMultiplier: 0.95,
      smoothWheel: true,
      prevent: (node) =>
        Boolean(
          node.closest('[data-lenis-prevent]') ||
            node.closest('[role="dialog"]')
        ),
    });

    lenis.on('scroll', ScrollTrigger.update);
    const win = window as Window & { __lenis?: Lenis };
    win.__lenis = lenis;

    const unsubscribe = subscribeToMasterTicker((timeSec) => {
      lenis.raf(timeSec * 1000);
    });

    const onFontsReady = () => ScrollTrigger.refresh();
    void document.fonts.ready.then(onFontsReady);
    window.addEventListener('load', onFontsReady);

    return () => {
      window.removeEventListener('load', onFontsReady);
      unsubscribe();
      if (win.__lenis === lenis) delete win.__lenis;
      lenis.destroy();
    };
  }, []);

  return null;
}
