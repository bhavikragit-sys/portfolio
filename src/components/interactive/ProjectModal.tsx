'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { getProjectBySlug, PROJECTS } from '@/data/projects';
import { getProjectTabMeta, ProjectSchematic } from './ProjectCard';
import { usePortfolioUi } from './ResumeContext';
import styles from './ProjectModal.module.scss';

const MODAL_EASE = [0.22, 1, 0.36, 1] as const;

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

export function ProjectModal() {
  const { selectedProjectSlug, openProject, closeProject } = usePortfolioUi();
  const prefersReducedMotion = useReducedMotion();
  const projectIndex = selectedProjectSlug
    ? PROJECTS.findIndex((p) => p.slug === selectedProjectSlug)
    : -1;
  const project = selectedProjectSlug
    ? getProjectBySlug(selectedProjectSlug)
    : undefined;

  const [switchDir, setSwitchDir] = useState(1);
  const [slideState, setSlideState] = useState<{ slug: string; idx: number; dir: number }>({
    slug: '',
    idx: 0,
    dir: 1,
  });
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const rawIdx = project && slideState.slug === project.slug ? slideState.idx : 0;
  const slideDir = project && slideState.slug === project.slug ? slideState.dir : 1;
  const safeIdx =
    project && project.images.length > 0 ? rawIdx % project.images.length : 0;
  const activeImage = project?.images[safeIdx];

  const stepProject = (delta: number) => {
    if (projectIndex < 0) return;
    setSwitchDir(delta >= 0 ? 1 : -1);
    const nextIdx = (projectIndex + delta + PROJECTS.length) % PROJECTS.length;
    const next = PROJECTS[nextIdx];
    if (next) openProject(next.slug);
  };

  useEffect(() => {
    if (!project) return;
    const prevOverflow = document.body.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    document.body.style.overflow = 'hidden';
    document.documentElement.classList.add('lenis-stopped');
    const t = window.setTimeout(() => closeBtnRef.current?.focus(), 60);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeProject();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSwitchDir(1);
        const nextIdx = (projectIndex + 1) % PROJECTS.length;
        const next = PROJECTS[nextIdx];
        if (next) openProject(next.slug);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSwitchDir(-1);
        const nextIdx = (projectIndex - 1 + PROJECTS.length) % PROJECTS.length;
        const next = PROJECTS[nextIdx];
        if (next) openProject(next.slug);
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
      document.documentElement.classList.remove('lenis-stopped');
    };
  }, [project, projectIndex, openProject, closeProject]);

  const tabMeta = project ? getProjectTabMeta(project.slug) : null;

  return (
    <AnimatePresence>
      {project && tabMeta && (
        <motion.div
          className={styles.backdrop}
          role="presentation"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.1 : 0.22, ease: 'easeOut' }}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeProject();
          }}
        >
          <motion.div
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-modal-title"
            data-lenis-prevent
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, scale: 1 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : {
                    opacity: 0,
                    scale: 0.97,
                    transition: { duration: 0.18, ease: 'easeIn' },
                  }
            }
            transition={{
              duration: prefersReducedMotion ? 0.1 : 0.26,
              ease: MODAL_EASE,
            }}
          >
            <CornerHandles />

            {/* Ultra-slim pinned top hairline bar */}
            <div className={styles.topBar}>
              <div className={styles.crumb}>
                <span className={styles.crumbPrefix}>projects /</span>
                <strong>{tabMeta.label}</strong>
              </div>

              <div className={styles.topActions}>
                <div className={styles.stepper} aria-label="Switch project">
                  <button
                    type="button"
                    className={styles.stepBtn}
                    onClick={() => stepProject(-1)}
                    aria-label="Previous project"
                  >
                    ←
                  </button>
                  <span className={styles.counter}>
                    {String(projectIndex + 1).padStart(2, '0')} /{' '}
                    {String(PROJECTS.length).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    className={styles.stepBtn}
                    onClick={() => stepProject(1)}
                    aria-label="Next project"
                  >
                    →
                  </button>
                </div>

                <button
                  ref={closeBtnRef}
                  type="button"
                  className={styles.closeBtn}
                  onClick={closeProject}
                >
                  CLOSE ×
                </button>
              </div>
            </div>

            {/* Compact 2-column body (fits one desktop screen with no scroll) */}
            <div className={styles.body} data-lenis-prevent>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={project.slug}
                  className={styles.layout}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, x: switchDir * 6 }
                  }
                  animate={{ opacity: 1, x: 0 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, x: switchDir * -6 }
                  }
                  transition={{
                    duration: prefersReducedMotion ? 0.08 : 0.14,
                    ease: MODAL_EASE,
                  }}
                >
                  {/* LEFT COLUMN (~55%): PREVIEW.RAW + concise NOTES.LOG */}
                  <div className={styles.leftCol}>
                    <section className={styles.subMod} aria-label="Project preview">
                      <CornerHandles />
                      <span className={`${styles.modTab} ${styles.tabOrange}`}>
                        PREVIEW.RAW
                      </span>

                      <div className={styles.frame}>
                        {activeImage ? (
                          <AnimatePresence mode="wait" initial={false}>
                            <motion.div
                              key={activeImage.src}
                              className={styles.imgStage}
                              initial={
                                prefersReducedMotion
                                  ? { opacity: 0 }
                                  : { opacity: 0, x: slideDir * 10 }
                              }
                              animate={{ opacity: 1, x: 0 }}
                              exit={
                                prefersReducedMotion
                                  ? { opacity: 0 }
                                  : { opacity: 0, x: slideDir * -10 }
                              }
                              transition={{ duration: 0.18, ease: MODAL_EASE }}
                            >
                              <Image
                                src={activeImage.src}
                                alt={activeImage.alt}
                                fill
                                loading="eager"
                                sizes="(max-width: 767px) 100vw, 440px"
                              />
                            </motion.div>
                          </AnimatePresence>
                        ) : (
                          <ProjectSchematic slug={project.slug} />
                        )}
                      </div>

                      {project.images.length > 1 && (
                        <div
                          className={styles.tabs}
                          role="tablist"
                          aria-label={`${project.title} screenshots`}
                        >
                          {project.images.map((img, idx) => {
                            const active = idx === safeIdx;
                            return (
                              <button
                                key={img.src}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                className={`${styles.tabBtn} ${
                                  active ? styles.tabBtnActive : ''
                                }`}
                                onClick={() =>
                                  setSlideState({
                                    slug: project.slug,
                                    idx,
                                    dir: idx >= safeIdx ? 1 : -1,
                                  })
                                }
                              >
                                {String(idx + 1).padStart(2, '0')}
                                {img.caption ? ` • ${img.caption}` : ''}
                                {active && (
                                  <motion.span
                                    layoutId={`mod-tab-line-${project.slug}`}
                                    className={styles.tabLine}
                                    transition={{
                                      type: 'spring',
                                      stiffness: 520,
                                      damping: 38,
                                    }}
                                  />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </section>

                    <section className={styles.subMod} aria-label="Engineering note">
                      <CornerHandles />
                      <span className={`${styles.modTab} ${styles.tabInk}`}>
                        NOTES.LOG
                      </span>
                      <p className={styles.noteText}>
                        {project.details.highlights?.[0] ?? project.details.whatIBuilt}
                      </p>
                    </section>
                  </div>

                  {/* RIGHT COLUMN (~45%): BRIEF.MD + compact 2-col STACK.HEX */}
                  <div className={styles.rightCol}>
                    <section className={styles.subMod} aria-label="Project brief">
                      <CornerHandles />
                      <span className={`${styles.modTab} ${styles.tabBlue}`}>
                        BRIEF.MD
                      </span>

                      <h2 id="project-modal-title" className={styles.title}>
                        {project.title}
                      </h2>
                      <p className={styles.summary}>{project.summary}</p>

                      {(project.liveUrl || project.githubUrl) && (
                        <div className={styles.ctaRow}>
                          {project.liveUrl && (
                            <a
                              href={project.liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={styles.primaryBtn}
                            >
                              OPEN LIVE SITE ↗
                            </a>
                          )}
                          {project.githubUrl && (
                            <a
                              href={project.githubUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={styles.secondaryBtn}
                            >
                              VIEW GITHUB
                            </a>
                          )}
                        </div>
                      )}
                    </section>

                    <section className={styles.subMod} aria-label="Technology stack">
                      <CornerHandles />
                      <span className={`${styles.modTab} ${styles.tabGreen}`}>
                        STACK.HEX
                      </span>

                      <div className={styles.hexGrid}>
                        {project.tech.map((item, idx) => (
                          <div key={item} className={styles.hexRow}>
                            <span className={styles.hexAddr}>
                              0x{String(idx).padStart(2, '0')}
                            </span>
                            <span className={styles.hexVal}>{item}</span>
                          </div>
                        ))}
                        <div className={styles.hexRow}>
                          <span className={styles.hexAddr}>
                            0x{String(project.tech.length).padStart(2, '0')}
                          </span>
                          <span
                            className={styles.blockCursor}
                            aria-hidden="true"
                          />
                        </div>
                      </div>
                    </section>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
