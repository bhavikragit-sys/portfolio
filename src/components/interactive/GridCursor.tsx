'use client';

import { useEffect, useRef } from 'react';
import { subscribeToMasterTicker } from '@/lib/motion/ticker';
import styles from './GridCursor.module.scss';

export function GridCursor() {
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!canHover || calm) return;

    const ring = ringRef.current;
    const dot = dotRef.current;
    if (!ring || !dot) return;

    const visibleCls = styles.visible ?? '';
    const activeCls = styles.ringActive ?? '';

    let tx = -100;
    let ty = -100;
    let rx = -100;
    let ry = -100;
    let visible = false;

    const onMove = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!visible) {
        visible = true;
        rx = tx;
        ry = ty;
        if (visibleCls) {
          ring.classList.add(visibleCls);
          dot.classList.add(visibleCls);
        }
      }

      const target = e.target as HTMLElement | null;
      const interactive = Boolean(
        target?.closest('a, button, input, textarea, canvas, [data-magnetic]')
      );
      if (activeCls) ring.classList.toggle(activeCls, interactive);
    };

    const onLeave = () => {
      visible = false;
      if (visibleCls) {
        ring.classList.remove(visibleCls);
        dot.classList.remove(visibleCls);
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);

    const unsubscribe = subscribeToMasterTicker(() => {
      if (!visible) return;
      rx += (tx - rx) * 0.18;
      ry += (ty - ry) * 0.18;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      dot.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
    });

    return () => {
      unsubscribe();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <div className={styles.cursorLayer} aria-hidden="true">
      <div ref={ringRef} className={styles.ring} />
      <div ref={dotRef} className={styles.dot} />
    </div>
  );
}
