'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ABOUT_MD,
  BHAVIK_JAVA,
  NOW_LOG_ITEMS,
  NOW_LOG_UPDATED,
  SKILL_CATEGORIES,
  SKILL_USAGE,
} from '@/data/about';
import { PROJECTS } from '@/data/projects';
import { MOTION_EASE } from '@/lib/motion/tokens';
import { usePortfolioUi } from './ResumeContext';
import styles from './AboutEditor.module.scss';

type TabId = 'about' | 'java' | 'skills' | 'now';

const TABS: readonly { id: TabId; label: string }[] = [
  { id: 'about', label: 'about.md' },
  { id: 'java', label: 'Bhavik.java' },
  { id: 'skills', label: 'skills.json' },
  { id: 'now', label: 'now.log' },
];

interface ConsoleEntry {
  id: number;
  text: string;
  muted?: boolean;
  projectSlugs?: { slug: string; title: string; status: string }[];
}

export function AboutEditor() {
  const editorRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const { openProject } = usePortfolioUi();

  const [activeTab, setActiveTab] = useState<TabId>('about');
  const [typedLen, setTypedLen] = useState(0);
  const [typingDone, setTypingDone] = useState(false);
  const [startedTyping, setStartedTyping] = useState(false);
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null);
  const [consoleLines, setConsoleLines] = useState<ConsoleEntry[]>([
    {
      id: 0,
      text: 'Ready. Open Bhavik.java to run or click a skill in skills.json.',
      muted: true,
    },
  ]);
  const lineIdRef = useRef(1);

  // Trigger typewriter once when the editor first enters the viewport
  useEffect(() => {
    const el = editorRef.current;
    if (!el || startedTyping) return;

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calm) {
      const t = window.setTimeout(() => {
        setStartedTyping(true);
        setTypedLen(ABOUT_MD.length);
        setTypingDone(true);
      }, 0);
      return () => window.clearTimeout(t);
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setStartedTyping(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [startedTyping]);

  // Smooth one-time typewriter interval (fast readable cadence)
  useEffect(() => {
    if (!startedTyping || typingDone) return;
    const id = window.setInterval(() => {
      setTypedLen((prev) => {
        const next = Math.min(ABOUT_MD.length, prev + 8);
        if (next >= ABOUT_MD.length) {
          window.clearInterval(id);
          setTypingDone(true);
        }
        return next;
      });
    }, 18);
    return () => window.clearInterval(id);
  }, [startedTyping, typingDone]);

  const skipTyping = () => {
    setStartedTyping(true);
    setTypedLen(ABOUT_MD.length);
    setTypingDone(true);
  };

  const handleRunJava = () => {
    const entries: ConsoleEntry[] = BHAVIK_JAVA.simulatedOutput.map((line) => ({
      id: lineIdRef.current++,
      text: line,
    }));
    setConsoleLines(entries);
  };

  const handleSkillClick = (skill: string) => {
    setSelectedSkill(skill);
    const target = skill.toLowerCase();
    const matched = PROJECTS.filter((p) =>
      p.tech.some((t) => t.toLowerCase() === target)
    ).map((p) => ({ slug: p.slug, title: p.title, status: p.status }));
    const note = SKILL_USAGE[skill];

    setConsoleLines([
      {
        id: lineIdRef.current++,
        text: `> inspect "${skill}"`,
        muted: true,
      },
      ...(note
        ? [
            {
              id: lineIdRef.current++,
              text: note,
            },
          ]
        : []),
      ...(matched.length > 0
        ? [
            {
              id: lineIdRef.current++,
              text: `Open in portfolio:`,
              projectSlugs: matched,
            },
          ]
        : []),
    ]);
  };

  const renderMarkdownLine = (raw: string, idx: number) => {
    const trimmed = raw.trim();
    if (!trimmed) return <div key={idx} className={styles.mdSpacer} />;
    if (trimmed.startsWith('## ')) {
      return (
        <div key={idx} className={styles.mdH2}>
          <span className={styles.mdHash}>## </span>
          {trimmed.slice(3)}
        </div>
      );
    }
    if (trimmed.startsWith('# ')) {
      return (
        <div key={idx} className={styles.mdH1}>
          <span className={styles.mdHash}># </span>
          {trimmed.slice(2)}
        </div>
      );
    }
    if (trimmed.startsWith('//')) {
      return (
        <div key={idx} className={styles.mdComment}>
          {trimmed}
        </div>
      );
    }

    // Inline **bold** and `code` tokens
    const parts = raw.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return (
      <div
        key={idx}
        className={trimmed.startsWith('- ') ? styles.mdBullet : styles.mdPara}
      >
        {parts.map((part, i) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={i} className={styles.mdBold}>
                {part.slice(2, -2)}
              </strong>
            );
          }
          if (part.startsWith('`') && part.endsWith('`')) {
            return (
              <code key={i} className={styles.mdCodeChip}>
                {part.slice(1, -1)}
              </code>
            );
          }
          return <span key={i}>{part}</span>;
        })}
      </div>
    );
  };

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    let nextIdx = -1;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % TABS.length;
    else if (e.key === 'ArrowLeft')
      nextIdx = (idx - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = TABS.length - 1;

    if (nextIdx >= 0) {
      e.preventDefault();
      const targetTab = TABS[nextIdx];
      if (targetTab) {
        setActiveTab(targetTab.id);
        tabRefs.current[nextIdx]?.focus();
      }
    }
  };

  const javaLines = useMemo(
    () => [
      { n: 1, node: <><span className={styles.kw}>public class</span> <span className={styles.type}>Bhavik</span> <span className={styles.punct}>{'{'}</span></> },
      { n: 2, node: <>{'  '}<span className={styles.kw}>String</span> name <span className={styles.punct}>=</span> <span className={styles.str}>&quot;{BHAVIK_JAVA.name}&quot;</span><span className={styles.punct}>;</span></> },
      { n: 3, node: <>{'  '}<span className={styles.kw}>String</span> location <span className={styles.punct}>=</span> <span className={styles.str}>&quot;{BHAVIK_JAVA.location}&quot;</span><span className={styles.punct}>;</span></> },
      { n: 4, node: <>{'  '}<span className={styles.kw}>String[]</span> focus <span className={styles.punct}>= {'{'}</span> <span className={styles.str}>&quot;full-stack&quot;</span><span className={styles.punct}>,</span> <span className={styles.str}>&quot;Java&quot;</span><span className={styles.punct}>,</span> <span className={styles.str}>&quot;DSA&quot;</span><span className={styles.punct}>,</span> <span className={styles.str}>&quot;AI&quot;</span> <span className={styles.punct}>{'};'}</span></> },
      { n: 5, node: <>{'  '}<span className={styles.kw}>String[]</span> learning <span className={styles.punct}>= {'{'}</span></> },
      { n: 6, node: <>{'    '}<span className={styles.str}>&quot;DSA in Java&quot;</span><span className={styles.punct}>,</span></> },
      { n: 7, node: <>{'    '}<span className={styles.str}>&quot;advanced JavaScript and React&quot;</span><span className={styles.punct}>,</span></> },
      { n: 8, node: <>{'    '}<span className={styles.str}>&quot;AI in web apps&quot;</span></> },
      { n: 9, node: <>{'  '}<span className={styles.punct}>{'};'}</span></> },
      { n: 10, node: <>&nbsp;</> },
      { n: 11, node: <>{'  '}<span className={styles.kw}>public static void</span> <span className={styles.type}>main</span><span className={styles.punct}>(</span><span className={styles.kw}>String[]</span> args<span className={styles.punct}>) {'{'}</span></> },
      { n: 12, node: <>{'    '}<span className={styles.cmt}>{'// simulated output — click Run'}</span></> },
      { n: 13, node: <>{'    '}System.out.println<span className={styles.punct}>(</span><span className={styles.str}>&quot;I want to build things worth using.&quot;</span><span className={styles.punct}>);</span></> },
      { n: 14, node: <>{'  '}<span className={styles.punct}>{'}'}</span></> },
      { n: 15, node: <span className={styles.punct}>{'}'}</span> },
    ],
    []
  );

  return (
    <div className={styles.editor} ref={editorRef}>
      {/* Accessible swipeable tab bar */}
      <div className={styles.tabBar}>
        <div className={styles.tabs} role="tablist" aria-label="About editor files">
          {TABS.map((tab, idx) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                id={`about-tab-${tab.id}`}
                aria-selected={active}
                aria-controls={`about-panel-${tab.id}`}
                tabIndex={active ? 0 : -1}
                className={`${styles.tab} ${active ? styles.tabActive : ''}`}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
              >
                {active && (
                  <motion.span
                    layoutId="about-editor-tab-line"
                    className={styles.tabLine}
                    transition={MOTION_EASE.springUi}
                  />
                )}
                <span
                  className={`${styles.tabDot} ${
                    active ? styles.tabDotActive : ''
                  }`}
                  aria-hidden="true"
                />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className={styles.toolbar}>
          {activeTab === 'about' && !typingDone && (
            <button
              type="button"
              className={styles.skipBtn}
              onClick={skipTyping}
            >
              Skip
            </button>
          )}
          {activeTab === 'java' && (
            <button
              type="button"
              className={styles.runBtn}
              onClick={handleRunJava}
            >
              ▶ Run
            </button>
          )}
        </div>
      </div>

      {/* Fixed-height code viewport */}
      <div className={styles.codeArea}>
        <AnimatePresence mode="wait">
          {activeTab === 'about' && (
            <motion.div
              key="about"
              role="tabpanel"
              id="about-panel-about"
              aria-labelledby="about-tab-about"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className={styles.proseWrap}
              onClick={() => {
                if (!typingDone) skipTyping();
              }}
              title={!typingDone ? 'Click to finish typing immediately' : undefined}
            >
              {typingDone ? (
                <div className={styles.mdDoc}>
                  {ABOUT_MD.split('\n').map((ln, idx) => renderMarkdownLine(ln, idx))}
                </div>
              ) : (
                <>
                  {ABOUT_MD.slice(0, typedLen)}
                  <span className={styles.caret} aria-hidden="true" />
                </>
              )}
            </motion.div>
          )}

          {activeTab === 'java' && (
            <motion.div
              key="java"
              role="tabpanel"
              id="about-panel-java"
              aria-labelledby="about-tab-java"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className={styles.codeLines}
            >
              {javaLines.map((line) => (
                <div key={line.n} className={styles.codeLine}>
                  <span className={styles.lineNum}>{line.n}</span>
                  <span className={styles.lineBody}>{line.node}</span>
                </div>
              ))}
            </motion.div>
          )}

          {activeTab === 'skills' && (
            <motion.div
              key="skills"
              role="tabpanel"
              id="about-panel-skills"
              aria-labelledby="about-tab-skills"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className={styles.codeLines}
            >
              <div className={styles.codeLine}>
                <span className={styles.lineNum}>1</span>
                <span className={styles.punct}>{'{'}</span>
              </div>
              {SKILL_CATEGORIES.map((cat, idx) => (
                <div key={cat.key} className={styles.codeLine}>
                  <span className={styles.lineNum}>{idx + 2}</span>
                  <span className={styles.lineBody}>
                    {'  '}
                    <span className={styles.key}>&quot;{cat.key}&quot;</span>
                    <span className={styles.punct}>: [</span>
                    {cat.items.map((skill, sIdx) => (
                      <span key={skill}>
                        <button
                          type="button"
                          className={`${styles.skillBtn} ${
                            selectedSkill === skill ? styles.skillBtnActive : ''
                          }`}
                          onClick={() => handleSkillClick(skill)}
                        >
                          &quot;{skill}&quot;
                        </button>
                        {sIdx < cat.items.length - 1 && (
                          <span className={styles.punct}>,</span>
                        )}
                      </span>
                    ))}
                    <span className={styles.punct}>
                      ]{idx < SKILL_CATEGORIES.length - 1 ? ',' : ''}
                    </span>
                  </span>
                </div>
              ))}
              <div className={styles.codeLine}>
                <span className={styles.lineNum}>7</span>
                <span className={styles.punct}>{'}'}</span>
              </div>
              <div className={styles.codeLine}>
                <span className={styles.lineNum}>8</span>
                <span className={styles.cmt}>
                  {'// click any skill to check projects in data/projects.ts'}
                </span>
              </div>
            </motion.div>
          )}

          {activeTab === 'now' && (
            <motion.div
              key="now"
              role="tabpanel"
              id="about-panel-now"
              aria-labelledby="about-tab-now"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className={styles.codeLines}
            >
              <div className={styles.codeLine}>
                <span className={styles.lineNum}>1</span>
                <span className={styles.cmt}>
                  # live log · last updated: {NOW_LOG_UPDATED}
                </span>
              </div>
              {NOW_LOG_ITEMS.map((item, idx) => (
                <div key={item.text} className={styles.codeLine}>
                  <span className={styles.lineNum}>{idx + 2}</span>
                  <span className={styles.lineBody}>
                    <span className={styles.kw}>[{item.tag}]</span>{' '}
                    <span className={styles.str}>{item.text}</span>
                  </span>
                </div>
              ))}
              <div className={styles.codeLine}>
                <span className={styles.lineNum}>{NOW_LOG_ITEMS.length + 2}</span>
                <span className={styles.lineBody}>
                  <span className={styles.cmt}>$ tail -f now.log</span>
                  <span className={styles.caret} aria-hidden="true" />
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Console below code */}
      <div className={styles.console}>
        <div className={styles.consoleHead}>
          <span>Console</span>
          <button
            type="button"
            className={styles.clearBtn}
            onClick={() => {
              setSelectedSkill(null);
              setConsoleLines([
                { id: lineIdRef.current++, text: 'Console cleared.', muted: true },
              ]);
            }}
          >
            Clear
          </button>
        </div>
        <div className={styles.consoleBody} role="status" aria-live="polite">
          {consoleLines.map((line) => (
            <div
              key={line.id}
              className={line.muted ? styles.consoleMuted : undefined}
            >
              <span>{line.text}</span>
              {line.projectSlugs && (
                <span style={{ marginLeft: '8px' }}>
                  {line.projectSlugs.map((proj) => (
                    <button
                      key={proj.slug}
                      type="button"
                      className={styles.consoleLink}
                      onClick={() => openProject(proj.slug)}
                    >
                      {proj.title} ({proj.status})
                    </button>
                  ))}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Server-rendered full text of all 4 files for crawlers & screen readers */}
      <div className="sr-only">
        <h3>about.md</h3>
        <p>{ABOUT_MD}</p>
        <h3>Bhavik.java</h3>
        <p>
          Name: {BHAVIK_JAVA.name}. Location: {BHAVIK_JAVA.location}. Focus:{' '}
          {BHAVIK_JAVA.focus.join(', ')}. Learning:{' '}
          {BHAVIK_JAVA.learning.join(', ')}.
        </p>
        <h3>skills.json</h3>
        <ul>
          {SKILL_CATEGORIES.map((cat) => (
            <li key={cat.key}>
              {cat.key}: {cat.items.join(', ')}
            </li>
          ))}
        </ul>
        <h3>now.log</h3>
        <ul>
          {NOW_LOG_ITEMS.map((item) => (
            <li key={item.text}>{item.text}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
