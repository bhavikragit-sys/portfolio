'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Magnetic } from '@/components/interactive/Magnetic';
import styles from '@/app/not-found.module.scss';

// 17x7 dot-matrix "404" glyph (0 = off, 1 = ink, 2 = red accent)
const MATRIX_404 = [
  '1...1.02220.1...1',
  '1...1.2...2.1...1',
  '1...1.2..22.1...1',
  '11111.2.2.2.11111',
  '....1.22..2.....1',
  '....1.2...2.....1',
  '....1.02220.....1',
];

type LedState = '0' | '1' | '2';

function nextState(current: LedState): LedState {
  if (current === '0') return '1';
  if (current === '1') return '2';
  return '0';
}

export function NotFoundView() {
  const pathname = usePathname();
  const displayPath =
    pathname && pathname.length > 0 ? `~ ${pathname}` : '~ / lost';

  const [overrides, setOverrides] = useState<Record<string, LedState>>({});

  const toggleDot = (key: string, base: LedState) => {
    setOverrides((prev) => ({
      ...prev,
      [key]: nextState(prev[key] ?? base),
    }));
  };

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <div className={styles.path} title={displayPath}>
          <span className={styles.redDot} aria-hidden="true" />
          <span className={styles.pathText}>{displayPath}</span>
        </div>

        <div className={styles.frame}>
          <span className={`${styles.cross} ${styles.cTL}`} aria-hidden="true">+</span>
          <span className={`${styles.cross} ${styles.cTR}`} aria-hidden="true">+</span>
          <span className={`${styles.cross} ${styles.cBL}`} aria-hidden="true">+</span>
          <span className={`${styles.cross} ${styles.cBR}`} aria-hidden="true">+</span>

          <div
            className={styles.matrix}
            role="img"
            aria-label="404 not found displayed in interactive dot matrix pixels"
          >
            {MATRIX_404.flatMap((row, r) =>
              row.split('').map((rawCell, c) => {
                const key = `${r}-${c}`;
                const base: LedState =
                  rawCell === '1' ? '1' : rawCell === '2' ? '2' : '0';
                const state = overrides[key] ?? base;
                const isBaseHot = base === '2' && !overrides[key];
                const cls =
                  state === '1'
                    ? `${styles.dot} ${styles.dotOn}`
                    : state === '2'
                      ? `${styles.dot} ${styles.dotHot} ${isBaseHot ? styles.dotPulse : ''}`
                      : styles.dot;

                return (
                  <button
                    key={key}
                    type="button"
                    tabIndex={-1}
                    aria-hidden="true"
                    className={cls}
                    onClick={() => toggleDot(key, base)}
                  />
                );
              })
            )}
          </div>

          <div className={styles.caption}>
            <span>ERR_ROUTE_MISSING</span>
            <span aria-hidden="true">·</span>
            <span>HTTP 404</span>
          </div>
        </div>

        <p className={styles.message}>No blueprint found at this coordinate.</p>

        <div className={styles.actions}>
          <Magnetic strength={0.25}>
            <Link href="/" className={styles.homeBtn}>
              ← back home
            </Link>
          </Magnetic>
          <Link href="/#dot-console" className={styles.egg}>
            visit the pets
          </Link>
        </div>

        <nav className={styles.quickLinks} aria-label="Quick navigation">
          <Link href="/">HOME</Link>
          <span aria-hidden="true">·</span>
          <Link href="/#projects">PROJECTS</Link>
          <span aria-hidden="true">·</span>
          <Link href="/#contact">CONTACT</Link>
        </nav>
      </div>
    </main>
  );
}
