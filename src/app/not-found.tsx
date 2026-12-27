import Link from 'next/link';
import { NotFoundRoom } from '@/components/interactive/NotFoundRoom';
import styles from './not-found.module.scss';

export default function NotFound() {
  return (
    <main className={styles.page}>
      <h1 className={styles.code}>404</h1>
      <NotFoundRoom />
      <Link href="/" className={styles.homeLink}>
        TAKE ME HOME
      </Link>
    </main>
  );
}
