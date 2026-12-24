'use client';

import { useRef, type ReactNode } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';

interface MagneticProps {
  children: ReactNode;
  strength?: number;
  className?: string;
}

export function Magnetic({
  children,
  strength = 0.28,
  className,
}: MagneticProps) {
  const ref = useRef<HTMLDivElement>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 320, damping: 22, mass: 0.4 });
  const y = useSpring(rawY, { stiffness: 320, damping: 22, mass: 0.4 });

  return (
    <motion.div
      ref={ref}
      className={className}
      style={{ display: 'inline-block', x, y }}
      data-magnetic
      onPointerMove={(e) => {
        if (!window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
          return;
        }
        const el = ref.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        rawX.set((e.clientX - (rect.left + rect.width / 2)) * strength);
        rawY.set((e.clientY - (rect.top + rect.height / 2)) * strength);
      }}
      onPointerLeave={() => {
        rawX.set(0);
        rawY.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}
