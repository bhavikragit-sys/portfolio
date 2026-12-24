'use client';

import { useEffect, useRef } from 'react';
import { revealHeadingText } from '@/lib/motion/anime';

interface ScrollHeadingProps {
  children: string;
  className?: string;
  mode?: 'words' | 'chars';
}

export function ScrollHeading({
  children,
  className = 'section-heading',
  mode = 'words',
}: ScrollHeadingProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = headingRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let reverted = false;
    let revertFn: (() => void) | undefined;

    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        io.disconnect();
        void revealHeadingText(el, mode).then((fn) => {
          if (reverted) {
            fn?.();
            return;
          }
          revertFn = fn;
        });
      },
      { threshold: 0.25 }
    );
    io.observe(el);

    return () => {
      reverted = true;
      io.disconnect();
      revertFn?.();
    };
  }, [mode]);

  return (
    <h2 ref={headingRef} className={className}>
      {children}
    </h2>
  );
}
