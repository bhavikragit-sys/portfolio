'use client';

import { useState, type ReactNode } from 'react';
import { scrambleElementText } from '@/lib/motion/anime';

interface ScrambleLinkProps {
  href: string;
  className?: string;
  external?: boolean;
  children: ReactNode;
  ariaLabel?: string;
}

export function ScrambleLink({
  href,
  className,
  external = false,
  children,
  ariaLabel,
}: ScrambleLinkProps) {
  const [textLabel] = useState(
    typeof children === 'string' ? children : undefined
  );

  return (
    <a
      href={href}
      className={className}
      aria-label={ariaLabel ?? textLabel}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      onMouseEnter={(e) => {
        void scrambleElementText(e.currentTarget);
      }}
      onFocus={(e) => {
        void scrambleElementText(e.currentTarget);
      }}
    >
      {children}
    </a>
  );
}
