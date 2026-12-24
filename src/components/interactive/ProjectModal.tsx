'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion } from 'motion/react';
import { getProjectBySlug } from '@/data/projects';
import { MOTION_EASE } from '@/lib/motion/tokens';
import { usePortfolioUi } from './ResumeContext';
import styles from './ProjectModal.module.scss';

export function ProjectModal() {
  const { selectedProjectSlug, closeProject } = usePortfolioUi();
  const project = selectedProjectSlug
    ? getProjectBySlug(selectedProjectSlug)
    : undefined;
  const [slideIdx, setSlideIdx] = useState(0);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const safeIdx =
    project && project.images.length > 0 ? slideIdx % project.images.length : 0;
  const activeImage = project?.images[safeIdx];

  useEffect(() => {
    if (!project) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.classList.add('lenis-stopped');
    const t = window.setTimeout(() => closeBtnRef.current?.focus(), 30);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeProject();
      } else if (e.key === 'ArrowRight' && project.images.length > 1) {
        setSlideIdx((i) => (i + 1) % project.images.length);
      } else if (e.key === 'ArrowLeft' && project.images.length > 1) {
        setSlideIdx(
          (i) => (i - 1 + project.images.length) % project.images.length
        );
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      document.documentElement.classList.remove('lenis-stopped');
    };
  }, [project, closeProject]);

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          className={styles.backdrop}
          role="presentation"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeProject();
          }}
        >
          <motion.div
            key={project.slug}
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-modal-title"
            data-lenis-prevent
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={MOTION_EASE.springUi}
          >
            <div className={styles.topBar}>
              <div className={styles.crumb}>
                <span>projects /</span>
                <strong>{project.slug}</strong>
                <span
                  className={`${styles.statusPill} ${
                    project.status === 'live'
                      ? styles.statusLive
                      : project.status === 'building'
                      ? styles.statusBuilding
                      : ''
                  }`}
                >
                  {project.status}
                </span>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                className={styles.closeBtn}
                onClick={closeProject}
              >
                Close ✕
              </button>
            </div>

            <div className={styles.body}>
              <div
                className={`${styles.heroSplit} ${
                  project.images.length === 0 ? styles.singleCol : ''
                }`}
              >
                {project.images.length > 0 && activeImage && (
                  <div className={styles.viewer}>
                    <div
                      className={`${styles.frame} ${
                        activeImage.contain ? styles.frameContain : ''
                      }`}
                    >
                      <AnimatePresence mode="wait">
                        <motion.div
                          key={activeImage.src}
                          initial={{ opacity: 0, scale: 1.02 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.985 }}
                          transition={{ duration: 0.24 }}
                          style={{ position: 'absolute', inset: 0 }}
                        >
                          <Image
                            src={activeImage.src}
                            alt={activeImage.alt}
                            fill
                            sizes="(max-width: 860px) 92vw, 520px"
                          />
                        </motion.div>
                      </AnimatePresence>
                      {activeImage.caption && (
                        <span className={styles.caption}>
                          {activeImage.caption}
                        </span>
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
                                active ? styles.tabActive : ''
                              }`}
                              onClick={() => setSlideIdx(idx)}
                            >
                              {active && (
                                <motion.span
                                  layoutId={`proj-tab-${project.slug}`}
                                  className={styles.tabIndicator}
                                  transition={MOTION_EASE.springUi}
                                />
                              )}
                              {String(idx + 1).padStart(2, '0')}
                              {img.caption ? ` · ${img.caption}` : ''}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                <div className={styles.info}>
                  <h3 id="project-modal-title" className={styles.title}>
                    {project.title}
                  </h3>
                  <p className={styles.lead}>{project.summary}</p>

                  {project.tech.length > 0 && (
                    <div className={styles.tags}>
                      {project.tech.map((tag) => (
                        <span key={tag} className={styles.tag}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {(project.liveUrl || project.githubUrl) && (
                    <div className={styles.ctaRow}>
                      {project.liveUrl && (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.primaryBtn}
                        >
                          Open live site ↗
                        </a>
                      )}
                      {project.githubUrl && (
                        <a
                          href={project.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.secondaryBtn}
                        >
                          View GitHub
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className={styles.narrative}>
                <div className={styles.block}>
                  <small>Problem</small>
                  <p>{project.details.problem}</p>
                </div>
                <div className={styles.block}>
                  <small>What I built</small>
                  <p>{project.details.whatIBuilt}</p>
                </div>
              </div>

              {project.details.highlights &&
                project.details.highlights.length > 0 && (
                  <ul className={styles.highlights}>
                    {project.details.highlights.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}

              {project.timeline && project.timeline.length > 0 && (
                <div className={styles.timelineSection}>
                  <small className={styles.timelineHead}>Project Timeline</small>
                  <ol className={styles.timelineList}>
                    {project.timeline.map((step) => (
                      <li key={step.phase} className={styles.timelineStep}>
                        <span
                          className={`${styles.timelineDot} ${
                            step.state === 'done'
                              ? styles.dotDone
                              : step.state === 'active'
                                ? styles.dotActive
                                : styles.dotUpcoming
                          }`}
                          aria-hidden="true"
                        />
                        <div className={styles.timelineMeta}>
                          <span className={styles.timelinePhase}>{step.phase}</span>
                          {step.date && (
                            <span className={styles.timelineDate}>{step.date}</span>
                          )}
                          <span className={styles.timelineState}>{step.state}</span>
                        </div>
                        <strong className={styles.timelineTitle}>
                          {step.title}
                        </strong>
                        <p className={styles.timelineDesc}>{step.description}</p>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
