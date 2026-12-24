import Link from 'next/link';
import { Magnetic } from '@/components/interactive/Magnetic';
import styles from './not-found.module.scss';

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

export default function NotFound() {
  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <div className={styles.path}>
          <span className={styles.redDot} aria-hidden="true" />
          <span>~ / lost</span>
        </div>

        <div
          className={styles.matrix}
          role="img"
          aria-label="404 not found displayed in dot matrix pixels"
        >
          {MATRIX_404.flatMap((row, r) =>
            row.split('').map((cell, c) => {
              const cls =
                cell === '1'
                  ? `${styles.dot} ${styles.dotOn}`
                  : cell === '2'
                  ? `${styles.dot} ${styles.dotHot}`
                  : styles.dot;
              return <span key={`${r}-${c}`} className={cls} />;
            })
          )}
        </div>

        <p className={styles.message}>
          This route isn&apos;t on the map. Head back to the grid or try a round
          of Breakout in the sidebar.
        </p>

        <div className={styles.actions}>
          <Magnetic strength={0.25}>
            <Link href="/" className={styles.homeBtn}>
              ← back home
            </Link>
          </Magnetic>
          <Link href="/#dot-console" className={styles.egg}>
            play BRK instead
          </Link>
        </div>
      </div>
    </main>
  );
}
