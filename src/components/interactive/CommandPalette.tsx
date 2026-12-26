'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SITE } from '@/data/site';
import { SKILL_CATEGORIES } from '@/data/about';
import { formatIstClock } from '@/data/status';
import { isIstSleepTime } from '@/data/pets';
import { PROJECTS, getProjectBySlug } from '@/data/projects';
import { MOTION_EASE } from '@/lib/motion/tokens';
import { usePortfolioUi } from './ResumeContext';
import styles from './CommandPalette.module.scss';

interface PaletteAction {
  id: string;
  group: 'Navigate' | 'Projects' | 'Console' | 'Actions' | 'External';
  label: string;
  meta: string;
  keywords: string;
  run: () => void;
}

interface TermEntry {
  id: number;
  cmd: string;
  lines: string[];
  tone?: 'normal' | 'secret';
}

const SECRET_COMMANDS = new Set([
  'arcade',
  'play',
  'brk',
  'breakout',
  'konami',
  'game',
  'iddqd',
]);

let nextLogId = 1;

export function CommandPalette() {
  const {
    paletteOpen,
    closePalette,
    openResume,
    openProject,
    setConsoleMode,
    markEmailCopied,
  } = usePortfolioUi();

  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const [toast, setToast] = useState('');
  const [history, setHistory] = useState<TermEntry[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const prevFocusRef = useRef<HTMLElement | null>(null);

  const pushOutput = useCallback(
    (cmd: string, lines: string[], tone: 'normal' | 'secret' = 'normal') => {
      const id = nextLogId++;
      setHistory((prev) => [...prev.slice(-5), { id, cmd, lines, tone }]);
    },
    []
  );

  const launchSecretGame = useCallback(
    (rawCmd: string) => {
      pushOutput(
        rawCmd,
        ['[UNLOCKED] booting dot-matrix breakout (BRK)...'],
        'secret'
      );
      setConsoleMode('brk');
      setToast('ARCADE UNLOCKED');
      window.setTimeout(() => {
        closePalette();
        setToast('');
        const consoleEl = document.getElementById('dot-console');
        consoleEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        window.setTimeout(() => {
          consoleEl?.querySelector('canvas')?.focus();
        }, 420);
      }, 650);
    },
    [closePalette, pushOutput, setConsoleMode]
  );

  const runTerminalCommand = useCallback(
    (rawInput: string): boolean => {
      const cleaned = rawInput.trim().replace(/^[/:\$]\s*/, '');
      const cmd = cleaned.toLowerCase();
      if (!cmd) return false;

      if (SECRET_COMMANDS.has(cmd)) {
        launchSecretGame(cleaned);
        setQuery('');
        return true;
      }

      const matchedProject = getProjectBySlug(cmd);
      if (matchedProject) {
        pushOutput(cleaned, [`Opening ${matchedProject.title}...`]);
        setQuery('');
        closePalette();
        openProject(matchedProject.slug);
        return true;
      }

      if (cmd === 'whoami') {
        pushOutput(cleaned, [
          `${SITE.fullName} — ${SITE.role}`,
          `${SITE.educationFull} · ${SITE.location}`,
          'Focus: full-stack development, Java, DSA and AI.',
        ]);
        setQuery('');
        return true;
      }

      if (cmd === 'projects' || cmd === 'ls') {
        pushOutput(
          cleaned,
          PROJECTS.map(
            (p, idx) =>
              `${String(idx + 1).padStart(2, '0')}  ${p.title.padEnd(10)} [${p.status}]  ${p.summary}`
          )
        );
        setQuery('');
        return true;
      }

      if (cmd === 'skills' || cmd === 'stack') {
        pushOutput(
          cleaned,
          SKILL_CATEGORIES.map((cat) => `${cat.key.padEnd(10)} ${cat.items.join(', ')}`)
        );
        setQuery('');
        return true;
      }

      if (cmd === 'status') {
        const istTime = formatIstClock(new Date());
        const petState = isIstSleepTime()
          ? 'sleeping (11pm–7am IST)'
          : 'awake & patrolling';
        pushOutput(cleaned, [
          `IST        ${istTime} (${SITE.location})`,
          `PET        ${petState}`,
          'STATUS     Open to internships & collabs',
        ]);
        setQuery('');
        return true;
      }

      if (cmd === 'ping') {
        pushOutput(cleaned, ['Jumping to PING.MSG...']);
        setQuery('');
        closePalette();
        const contactEl = document.getElementById('contact');
        contactEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        window.setTimeout(() => {
          document
            .querySelector<HTMLInputElement>('input[name="name"]')
            ?.focus();
        }, 420);
        return true;
      }

      if (cmd === 'resume' || cmd === 'cv') {
        pushOutput(cleaned, ['Downloading resume PDF...']);
        setQuery('');
        closePalette();
        openResume();
        return true;
      }

      if (cmd === 'email' || cmd === 'copy' || cmd === 'copy email') {
        void navigator.clipboard?.writeText(SITE.email).catch(() => undefined);
        markEmailCopied();
        pushOutput(cleaned, [`COPIED · OK  (${SITE.email})`], 'secret');
        setQuery('');
        return true;
      }

      if (cmd === 'clear' || cmd === 'cls') {
        setHistory([]);
        setQuery('');
        return true;
      }

      if (cmd === 'help' || cmd === '?') {
        pushOutput(cleaned, [
          'Commands: status · stack · ping · copy email · whoami · projects · resume · clear · <slug>',
          'Hint: there is also a hidden command that starts a game.',
        ]);
        setQuery('');
        return true;
      }

      return false;
    },
    [closePalette, launchSecretGame, markEmailCopied, openProject, openResume, pushOutput]
  );

  const actions = useMemo<PaletteAction[]>(
    () => [
      ...SITE.nav.map((item, idx) => ({
        id: `nav-${item.id}`,
        group: 'Navigate' as const,
        label: item.label,
        meta: `0${idx + 1}`,
        keywords: `go scroll jump ${item.id} ${item.label}`,
        run: () => {
          document
            .getElementById(item.id)
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          closePalette();
        },
      })),
      ...PROJECTS.map((project) => ({
        id: `proj-${project.slug}`,
        group: 'Projects' as const,
        label: project.title,
        meta: project.status,
        keywords: `project ${project.slug} ${project.title} ${project.tech.join(' ')}`,
        run: () => {
          closePalette();
          openProject(project.slug);
        },
      })),
      {
        id: 'action-resume',
        group: 'Actions',
        label: 'Download resume',
        meta: 'PDF',
        keywords: 'cv resume pdf download bio education ycce',
        run: () => {
          closePalette();
          openResume();
        },
      },
      {
        id: 'action-status',
        group: 'Actions',
        label: 'status',
        meta: 'IST · pet · availability',
        keywords: 'status time ist clock pet awake sleeping availability',
        run: () => {
          const istTime = formatIstClock(new Date());
          const petState = isIstSleepTime()
            ? 'sleeping (11pm–7am IST)'
            : 'awake & patrolling';
          pushOutput('status', [
            `IST        ${istTime} (${SITE.location})`,
            `PET        ${petState}`,
            'STATUS     Open to internships & collabs',
          ]);
        },
      },
      {
        id: 'action-stack',
        group: 'Actions',
        label: 'stack',
        meta: 'skills readout',
        keywords: 'stack skills tech languages frontend backend',
        run: () => {
          pushOutput(
            'stack',
            SKILL_CATEGORIES.map((cat) => `${cat.key.padEnd(10)} ${cat.items.join(', ')}`)
          );
        },
      },
      {
        id: 'action-ping',
        group: 'Actions',
        label: 'ping',
        meta: 'PING.MSG',
        keywords: 'ping message note contact form focus name',
        run: () => {
          closePalette();
          document
            .getElementById('contact')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          window.setTimeout(() => {
            document
              .querySelector<HTMLInputElement>('input[name="name"]')
              ?.focus();
          }, 420);
        },
      },
      {
        id: 'action-copy-email',
        group: 'Actions',
        label: 'Copy email address',
        meta: SITE.email,
        keywords: 'copy email mail contact',
        run: () => {
          void navigator.clipboard
            ?.writeText(SITE.email)
            .then(() => {
              markEmailCopied();
              setToast('COPIED · OK');
              window.setTimeout(() => {
                setToast('');
                closePalette();
              }, 800);
            })
            .catch(() => closePalette());
        },
      },
      {
        id: 'console-dot',
        group: 'Console',
        label: 'Flip-Dot Sketchpad (DOT)',
        meta: 'sidebar',
        keywords: 'draw sketch pixel flip dot board',
        run: () => {
          setConsoleMode('dot');
          document
            .getElementById('dot-console')
            ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          closePalette();
        },
      },
      {
        id: 'console-seq',
        group: 'Console',
        label: 'Pixel Step Sequencer (SEQ)',
        meta: 'sidebar',
        keywords: 'music sound beat synth sequencer seq',
        run: () => {
          setConsoleMode('seq');
          document
            .getElementById('dot-console')
            ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          closePalette();
        },
      },
      {
        id: 'ext-github',
        group: 'External',
        label: 'GitHub',
        meta: SITE.links.githubHandle,
        keywords: 'github code repo source',
        run: () => {
          window.open(SITE.links.github, '_blank', 'noopener,noreferrer');
          closePalette();
        },
      },
      {
        id: 'ext-linkedin',
        group: 'External',
        label: 'LinkedIn',
        meta: 'profile',
        keywords: 'linkedin connect network',
        run: () => {
          window.open(SITE.links.linkedin, '_blank', 'noopener,noreferrer');
          closePalette();
        },
      },
      {
        id: 'ext-leetcode',
        group: 'External',
        label: 'LeetCode',
        meta: SITE.links.leetcodeHandle,
        keywords: 'leetcode dsa java problems',
        run: () => {
          window.open(SITE.links.leetcode, '_blank', 'noopener,noreferrer');
          closePalette();
        },
      },
    ],
    [closePalette, markEmailCopied, openProject, openResume, pushOutput, setConsoleMode]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.group.toLowerCase().includes(q) ||
        a.keywords.toLowerCase().includes(q)
    );
  }, [actions, query]);

  // Single owner of global Ctrl/Cmd+K lives in ClientOverlays.tsx.
  // Reset query/active index on open, lock scroll, handle Escape, and restore focus on close.
  useEffect(() => {
    if (!paletteOpen) return;
    prevFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const savedScrollY = window.scrollY;
    const prevOverflow = document.body.style.overflow;
    const prevPosition = document.body.style.position;
    const prevTop = document.body.style.top;
    const prevLeft = document.body.style.left;
    const prevRight = document.body.style.right;
    document.body.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.top = `-${savedScrollY}px`;
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.documentElement.classList.add('lenis-stopped');
    const resetT = window.setTimeout(() => {
      setQuery('');
      setActiveIdx(0);
      inputRef.current?.focus();
    }, 20);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closePalette();
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.clearTimeout(resetT);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      document.body.style.position = prevPosition;
      document.body.style.top = prevTop;
      document.body.style.left = prevLeft;
      document.body.style.right = prevRight;
      document.documentElement.classList.remove('lenis-stopped');
      window.scrollTo({ top: savedScrollY, behavior: 'instant' });
      prevFocusRef.current?.focus?.();
    };
  }, [paletteOpen, closePalette]);

  // Single flat ordered list matching exact top-to-bottom visual render order
  const groups = useMemo(() => {
    const map = new Map<PaletteAction['group'], PaletteAction[]>();
    for (const item of filtered) {
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    }
    return [...map.entries()];
  }, [filtered]);

  const orderedItems = useMemo(
    () => groups.flatMap(([, items]) => items),
    [groups]
  );

  // Build non-mutating visual group slices with precomputed flat indices
  const indexedGroups = useMemo(() => {
    let cursor = 0;
    return groups.map(([group, items]) => ({
      group,
      items: items.map((item) => ({ item, flatIndex: cursor++ })),
    }));
  }, [groups]);

  // Keep the keyboard-selected option scrolled into view via its exact flat ref
  useEffect(() => {
    if (!paletteOpen) return;
    const activeEl = itemRefs.current[activeIdx];
    if (activeEl) {
      activeEl.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
  }, [activeIdx, paletteOpen, orderedItems.length]);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const count = orderedItems.length;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (count > 0) setActiveIdx((prev) => (prev + 1) % count);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (count > 0) setActiveIdx((prev) => (prev - 1 + count) % count);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (runTerminalCommand(query)) return;
      orderedItems[activeIdx]?.run();
    }
  };

  return (
    <AnimatePresence>
      {paletteOpen && (
        <motion.div
          className={styles.backdrop}
          role="presentation"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) closePalette();
          }}
        >
          <motion.div
            className={styles.panel}
            role="dialog"
            aria-modal="true"
            aria-label="Command palette and mini terminal"
            data-lenis-prevent
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={MOTION_EASE.springUi}
          >
            <div className={styles.inputRow}>
              <span className={styles.prompt} aria-hidden="true">
                ~/$
              </span>
              <input
                ref={inputRef}
                type="text"
                className={styles.input}
                placeholder="Type whoami, projects, resume, help..."
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIdx(0);
                }}
                onKeyDown={handleInputKeyDown}
              />
              <button
                type="button"
                className={styles.escTag}
                onClick={closePalette}
                aria-label="Close command palette"
              >
                ESC
              </button>
            </div>

            {history.length > 0 && (
              <div className={styles.terminalOut} aria-live="polite">
                {history.map((entry) => (
                  <div key={entry.id} className={styles.termEntry}>
                    <div className={styles.termCmd}>~/$ {entry.cmd}</div>
                    {entry.lines.map((line, i) => (
                      <div
                        key={i}
                        className={`${styles.termLine} ${
                          entry.tone === 'secret' ? styles.termSecret : ''
                        }`}
                      >
                        {line}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}

            <div ref={listRef} className={styles.list}>
              {orderedItems.length === 0 ? (
                <div className={styles.empty}>
                  No menu match — try typing <code>help</code> and pressing ↵.
                </div>
              ) : (
                indexedGroups.map(({ group, items }) => (
                  <div key={group}>
                    <div className={styles.groupLabel}>{group}</div>
                    {items.map(({ item, flatIndex }) => {
                      const isActive = flatIndex === activeIdx;
                      return (
                        <button
                          key={item.id}
                          ref={(el) => {
                            itemRefs.current[flatIndex] = el;
                          }}
                          type="button"
                          data-palette-idx={flatIndex}
                          className={`${styles.item} ${
                            isActive ? styles.itemActive : ''
                          }`}
                          onMouseEnter={() => setActiveIdx(flatIndex)}
                          onClick={item.run}
                        >
                          <span>{item.label}</span>
                          <span className={styles.itemMeta}>{item.meta}</span>
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>

            <div className={styles.footer}>
              <span>try: whoami · projects · help</span>
              <span className={toast ? styles.toast : ''}>
                {toast || 'Ctrl+K'}
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
