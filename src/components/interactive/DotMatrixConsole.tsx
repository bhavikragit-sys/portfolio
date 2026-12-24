'use client';

import { usePortfolioUi, type ConsoleMode } from './ResumeContext';
import { BreakoutMode } from './modes/BreakoutMode';
import { FlipDotMode } from './modes/FlipDotMode';
import { SequencerMode } from './modes/SequencerMode';
import styles from './DotMatrixConsole.module.scss';

const MODES: readonly { id: ConsoleMode; label: string; title: string }[] = [
  { id: 'brk', label: 'BRK', title: 'Mini Breakout' },
  { id: 'dot', label: 'DOT', title: 'Flip-Dot Sketchpad' },
  { id: 'seq', label: 'SEQ', title: 'Pixel Step Sequencer' },
];

export function DotMatrixConsole() {
  const { consoleMode, setConsoleMode } = usePortfolioUi();

  return (
    <div
      id="dot-console"
      className={styles.console}
      aria-label="Interactive dot-matrix console"
      data-intro="console"
    >
      <div className={styles.tabs} role="tablist" aria-label="Console mode">
        {MODES.map((m) => {
          const active = consoleMode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={active}
              title={m.title}
              className={`${styles.tab} ${active ? styles.tabActive : ''}`}
              onClick={() => setConsoleMode(m.id)}
            >
              <span
                className={`${styles.led} ${active ? styles.ledOn : ''}`}
                aria-hidden="true"
              />
              {m.label}
            </button>
          );
        })}
      </div>

      <div role="tabpanel">
        {consoleMode === 'brk' && <BreakoutMode />}
        {consoleMode === 'dot' && <FlipDotMode />}
        {consoleMode === 'seq' && <SequencerMode />}
      </div>
    </div>
  );
}
