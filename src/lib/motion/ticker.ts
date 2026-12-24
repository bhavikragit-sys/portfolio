'use client';

import { ensureGsapPlugins, gsap } from './gsap';

export type TickerSubscriber = (timeSec: number, deltaTimeMs: number) => void;

const subscribers = new Set<TickerSubscriber>();
let attached = false;

function onTick(timeSec: number, deltaTimeMs: number): void {
  if (typeof document !== 'undefined' && document.hidden) return;
  subscribers.forEach((fn) => fn(timeSec, deltaTimeMs));
}

export function subscribeToMasterTicker(fn: TickerSubscriber): () => void {
  ensureGsapPlugins();
  subscribers.add(fn);
  if (!attached) {
    gsap.ticker.add(onTick);
    attached = true;
  }
  return () => {
    subscribers.delete(fn);
    if (subscribers.size === 0 && attached) {
      gsap.ticker.remove(onTick);
      attached = false;
    }
  };
}
