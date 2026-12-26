'use client';

import { useState } from 'react';
import {
  STACK_ELEMENTS,
  type StackCategory,
  type StackElement,
} from '@/data/about';
import styles from './StackSys.module.scss';

type FilterValue = 'all' | StackCategory;

const FILTERS: readonly { id: FilterValue; label: string }[] = [
  { id: 'all', label: 'all' },
  { id: 'languages', label: 'languages' },
  { id: 'web', label: 'web' },
  { id: 'data', label: 'data' },
  { id: 'tools', label: 'tools' },
];

function CornerHandles() {
  return (
    <>
      <span className={`${styles.handle} ${styles.hTL}`} aria-hidden="true" />
      <span className={`${styles.handle} ${styles.hTR}`} aria-hidden="true" />
      <span className={`${styles.handle} ${styles.hBL}`} aria-hidden="true" />
      <span className={`${styles.handle} ${styles.hBR}`} aria-hidden="true" />
    </>
  );
}

export function StackSys({ embedded = false }: { embedded?: boolean }) {
  const [filter, setFilter] = useState<FilterValue>('all');
  const [hovered, setHovered] = useState<StackElement | null>(null);

  const activeCount =
    filter === 'all'
      ? STACK_ELEMENTS.length
      : STACK_ELEMENTS.filter((item) => item.category === filter).length;

  const content = (
    <>
      <ul className={styles.grid} aria-label="Technical stack periodic table">
        {STACK_ELEMENTS.map((el) => {
          const matches = filter === 'all' || el.category === filter;
          const isData = el.category === 'data';
          const isFilteredActive = filter !== 'all' && matches;

          return (
            <li key={el.index} className={styles.cell}>
              <button
                type="button"
                className={`${styles.tile} ${
                  !matches ? styles.tileDim : ''
                } ${isFilteredActive ? (isData ? styles.tileActiveData : styles.tileActive) : ''} ${
                  isData ? styles.tileDataTone : ''
                }`}
                onMouseEnter={() => setHovered(el)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(el)}
                onBlur={() => setHovered(null)}
                aria-label={`${el.index} ${el.name} (${el.category})`}
              >
                <span className={styles.index}>{el.index}</span>
                <span className={styles.symbol}>{el.symbol}</span>
                <span className={styles.name}>{el.name}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className={styles.footer}>
        <div
          className={styles.filterRow}
          role="group"
          aria-label="Filter stack by category"
        >
          {FILTERS.map((f) => {
            const active = filter === f.id;
            const isDataFilter = f.id === 'data';
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                className={`${styles.filterBtn} ${
                  active
                    ? isDataFilter
                      ? styles.filterActiveData
                      : styles.filterActive
                    : ''
                }`}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <span className={styles.readout} aria-live="polite">
          {hovered ? (
            hovered.usedIn && hovered.usedIn.length > 0 ? (
              <>
                {hovered.index} · {hovered.name} → {hovered.usedIn.join(', ')}
              </>
            ) : (
              <>
                {hovered.index} · {hovered.name} ({hovered.category})
              </>
            )
          ) : (
            <>
              {String(activeCount).padStart(2, '0')} /{' '}
              {String(STACK_ELEMENTS.length).padStart(2, '0')} indexed
            </>
          )}
        </span>
      </div>
    </>
  );

  if (embedded) {
    return <div className={styles.embedded}>{content}</div>;
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.module}>
        <CornerHandles />
        <span className={styles.tab}>STACK.SYS</span>
        {content}
      </div>
    </div>
  );
}
