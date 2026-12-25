'use client';

import type { CSSProperties } from 'react';
import Image from 'next/image';
import type { ProjectEntry } from '@/data/projects';
import { usePortfolioUi } from './ResumeContext';
import styles from './ProjectCard.module.scss';

interface ProjectCardProps {
  project: ProjectEntry;
  indexLabel: string;
  stackIndex?: number;
}

export function getProjectTabMeta(slug: string): {
  label: string;
  tone: 'green' | 'orange' | 'blue' | 'ink';
  pulse?: boolean;
} {
  switch (slug) {
    case 'stayora':
      return { label: 'STAYORA.LIVE', tone: 'green', pulse: true };
    case 'craveit':
      return { label: 'CRAVEIT.DEV', tone: 'orange' };
    case 'tark':
      return { label: 'TARK.SYS', tone: 'blue' };
    case 'evolv':
      return { label: 'EVOLV.LOG', tone: 'ink' };
    default:
      return { label: `${slug.toUpperCase()}.APP`, tone: 'ink' };
  }
}

export function ProjectSchematic({ slug }: { slug: string }) {
  if (slug === 'craveit') {
    // Minimal vertical reel frame outline + play notch
    return (
      <div className={styles.schematic} aria-hidden="true">
        <svg viewBox="0 0 320 180" fill="none" className={styles.schemSvg}>
          <rect
            x="112"
            y="18"
            width="96"
            height="144"
            stroke="rgba(236,233,225,0.42)"
            strokeWidth="1"
          />
          <rect
            x="120"
            y="26"
            width="80"
            height="104"
            stroke="rgba(255,79,36,0.45)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <polygon
            points="154,68 154,88 172,78"
            fill="none"
            stroke="#ff4f24"
            strokeWidth="1.25"
          />
          <line x1="120" y1="142" x2="178" y2="142" stroke="rgba(236,233,225,0.38)" strokeWidth="1.5" />
          <line x1="120" y1="150" x2="156" y2="150" stroke="rgba(236,233,225,0.2)" strokeWidth="1.5" />
          <line x1="224" y1="108" x2="238" y2="108" stroke="rgba(236,233,225,0.28)" strokeWidth="1" />
          <line x1="224" y1="122" x2="246" y2="122" stroke="rgba(236,233,225,0.28)" strokeWidth="1" />
          <line x1="224" y1="136" x2="234" y2="136" stroke="rgba(236,233,225,0.28)" strokeWidth="1" />
          <text x="20" y="34" fill="rgba(141,138,132,0.7)" fontSize="9" fontFamily="monospace">
            9:16
          </text>
          <text x="20" y="156" fill="rgba(255,79,36,0.75)" fontSize="8" fontFamily="monospace">
            REEL_FEED
          </text>
        </svg>
      </div>
    );
  }

  if (slug === 'tark') {
    // Sparse axis ticks + subtle line-chart path
    return (
      <div className={styles.schematic} aria-hidden="true">
        <svg viewBox="0 0 320 180" fill="none" className={styles.schemSvg}>
          <line x1="36" y1="144" x2="288" y2="144" stroke="rgba(236,233,225,0.28)" strokeWidth="1" />
          <line x1="36" y1="30" x2="36" y2="144" stroke="rgba(236,233,225,0.28)" strokeWidth="1" />
          {[56, 84, 112].map((y) => (
            <line key={y} x1="30" y1={y} x2="36" y2={y} stroke="rgba(236,233,225,0.3)" strokeWidth="1" />
          ))}
          {[78, 126, 174, 222, 270].map((x) => (
            <line key={x} x1={x} y1="144" x2={x} y2="150" stroke="rgba(236,233,225,0.3)" strokeWidth="1" />
          ))}
          <polyline
            points="44,126 78,118 112,124 148,92 184,98 220,62 254,70 282,42"
            stroke="#2563eb"
            strokeWidth="1.5"
            fill="none"
          />
          <circle cx="220" cy="62" r="3" fill="#2563eb" />
          <circle cx="282" cy="42" r="3" fill="#ece9e1" />
          <line x1="220" y1="62" x2="220" y2="144" stroke="rgba(37,99,235,0.28)" strokeDasharray="2 3" />
          <text x="44" y="28" fill="rgba(141,138,132,0.72)" fontSize="8" fontFamily="monospace">
            ORDER_FLOW
          </text>
        </svg>
      </div>
    );
  }

  // EVOLV: minimal stepped progress / habit grid bars
  return (
    <div className={styles.schematic} aria-hidden="true">
      <svg viewBox="0 0 320 180" fill="none" className={styles.schemSvg}>
        {[0, 1, 2, 3, 4, 5, 6].map((col) => {
          const filled = [2, 4, 3, 5, 4, 6, 5][col] ?? 3;
          return [0, 1, 2, 3, 4, 5].map((row) => {
            const x = 68 + col * 28;
            const y = 132 - row * 18;
            const isOn = row < filled;
            return (
              <rect
                key={`${col}-${row}`}
                x={x}
                y={y}
                width="16"
                height="10"
                fill={
                  isOn
                    ? col === 6 && row === filled - 1
                      ? '#35f26a'
                      : 'rgba(236,233,225,0.72)'
                    : 'transparent'
                }
                stroke={isOn ? 'transparent' : 'rgba(236,233,225,0.2)'}
                strokeWidth="1"
              />
            );
          });
        })}
        <text x="68" y="158" fill="rgba(141,138,132,0.7)" fontSize="8" fontFamily="monospace">
          HABIT_GRID · STEPPED
        </text>
      </svg>
    </div>
  );
}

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

export function ProjectCard({
  project,
  indexLabel,
  stackIndex = 0,
}: ProjectCardProps) {
  const { openProject } = usePortfolioUi();
  const tab = getProjectTabMeta(project.slug);
  const coverImage = project.images[0];

  const handleOpen = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    openProject(project.slug, {
      left: r.left,
      top: r.top,
      width: r.width,
      height: r.height,
    });
  };

  return (
    <article
      className={styles.card}
      style={{ '--stack-i': stackIndex } as CSSProperties}
      role="button"
      tabIndex={0}
      aria-label={`Inspect ${project.title}`}
      onClick={(e) => handleOpen(e.currentTarget)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleOpen(e.currentTarget);
        }
      }}
      data-project-card={project.slug}
      data-proj-reveal
    >
      <CornerHandles />

      <span
        className={`${styles.tab} ${
          tab.tone === 'green'
            ? styles.tabGreen
            : tab.tone === 'orange'
              ? styles.tabOrange
              : tab.tone === 'blue'
                ? styles.tabBlue
                : styles.tabInk
        }`}
      >
        {tab.pulse && <i className={styles.tabDot} aria-hidden="true" />}
        {tab.label}
      </span>

      {/* Sharp 0px-corner visual frame */}
      <div className={styles.frame}>
        {coverImage ? (
          <div className={styles.imgWrap}>
            <Image
              src={coverImage.src}
              alt={coverImage.alt}
              fill
              sizes="(max-width: 767px) 100vw, 420px"
            />
          </div>
        ) : (
          <ProjectSchematic slug={project.slug} />
        )}
      </div>

      {/* Consistent footer aligned across all 4 cards */}
      <div className={styles.footer}>
        <div className={styles.metaRow}>
          <span className={styles.index}>{indexLabel}</span>
          <span className={styles.inspect}>INSPECT ↗</span>
        </div>

        <h3 className={styles.title}>{project.title}</h3>
        <p className={styles.summary}>{project.summary}</p>
      </div>
    </article>
  );
}
