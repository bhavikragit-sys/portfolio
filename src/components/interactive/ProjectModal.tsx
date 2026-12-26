'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import Image from 'next/image';
import { getProjectBySlug, PROJECTS } from '@/data/projects';
import { getProjectTabMeta, ProjectSchematic } from './ProjectCard';
import { usePortfolioUi, type ProjectOriginRect } from './ResumeContext';
import styles from './ProjectModal.module.scss';

const OPEN_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const OPEN_MS = 340;
const CLOSE_MS = 220;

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

function getDeltaTransform(
  cardRect: ProjectOriginRect,
  modalRect: DOMRect
): string {
  const dx =
    cardRect.left + cardRect.width / 2 - (modalRect.left + modalRect.width / 2);
  const dy =
    cardRect.top + cardRect.height / 2 - (modalRect.top + modalRect.height / 2);
  const sx = Math.max(0.25, cardRect.width / Math.max(1, modalRect.width));
  const sy = Math.max(0.25, cardRect.height / Math.max(1, modalRect.height));
  return `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
}

export function ProjectModal() {
  const {
    selectedProjectSlug,
    projectOriginRect,
    openProject,
    closeProject,
  } = usePortfolioUi();

  const [mountedSlug, setMountedSlug] = useState<string | null>(
    selectedProjectSlug
  );
  const [slideState, setSlideState] = useState<{ slug: string; idx: number }>({
    slug: '',
    idx: 0,
  });

  const backdropRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const originRef = useRef<ProjectOriginRect | null>(projectOriginRect);
  const closeTimerRef = useRef<number | null>(null);
  const isFirstOpenRef = useRef(true);
  const isClosingRef = useRef(false);

  useEffect(() => {
    originRef.current = projectOriginRect;
  }, [projectOriginRect]);

  const activeSlug = selectedProjectSlug ?? mountedSlug;
  const projectIndex = activeSlug
    ? PROJECTS.findIndex((p) => p.slug === activeSlug)
    : -1;
  const project = activeSlug ? getProjectBySlug(activeSlug) : undefined;
  const tabMeta = project ? getProjectTabMeta(project.slug) : null;

  const rawIdx =
    project && slideState.slug === project.slug ? slideState.idx : 0;
  const safeIdx =
    project && project.images.length > 0 ? rawIdx % project.images.length : 0;
  const activeImage = project?.images[safeIdx];

  const requestClose = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    closeProject();
  }, [closeProject]);

  // Sync mount/unmount lifecycle with smooth FLIP open & collapse-back close
  useEffect(() => {
    if (selectedProjectSlug) {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      isClosingRef.current = false;
      const t = window.setTimeout(() => setMountedSlug(selectedProjectSlug), 0);
      return () => window.clearTimeout(t);
    }

    if (!mountedSlug) return;

    const modal = modalRef.current;
    const backdrop = backdropRef.current;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Re-query the card in case viewport/scroll changed
    const cardEl = document.querySelector<HTMLElement>(
      `[data-project-card="${mountedSlug}"]`
    );
    const liveCardRect = cardEl
      ? (() => {
          const r = cardEl.getBoundingClientRect();
          return r.width > 0 && r.height > 0
            ? { left: r.left, top: r.top, width: r.width, height: r.height }
            : null;
        })()
      : originRef.current;

    if (backdrop) {
      backdrop.style.transition = `opacity ${calm ? 120 : CLOSE_MS}ms ${OPEN_EASE}`;
      backdrop.style.opacity = '0';
    }

    if (modal) {
      if (calm) {
        modal.style.transition = 'opacity 120ms ease-out';
        modal.style.opacity = '0';
      } else {
        const modalRect = modal.getBoundingClientRect();
        const targetTransform = liveCardRect
          ? getDeltaTransform(liveCardRect, modalRect)
          : 'translate3d(0, 16px, 0) scale(0.95)';

        modal.style.transition = `transform ${CLOSE_MS}ms ${OPEN_EASE}, opacity ${CLOSE_MS}ms ${OPEN_EASE}`;
        modal.style.transform = targetTransform;
        modal.style.opacity = '0';
      }
    }

    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      isFirstOpenRef.current = true;
      isClosingRef.current = false;
      setMountedSlug(null);
    }, calm ? 130 : CLOSE_MS + 16);

    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, [selectedProjectSlug, mountedSlug]);

  // FLIP entrance strictly on initial open (not on <- / -> project switch)
  useLayoutEffect(() => {
    if (!mountedSlug || !selectedProjectSlug || !isFirstOpenRef.current) return;
    isFirstOpenRef.current = false;

    const modal = modalRef.current;
    const backdrop = backdropRef.current;
    if (!modal || !backdrop) return;

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Backdrop starts transparent and fades in smoothly
    backdrop.style.transition = 'none';
    backdrop.style.opacity = '0';

    if (calm) {
      modal.style.transition = 'none';
      modal.style.transform = 'none';
      modal.style.opacity = '0';
      void modal.offsetWidth;

      const raf = window.requestAnimationFrame(() => {
        backdrop.style.transition = 'opacity 140ms ease-out';
        backdrop.style.opacity = '1';
        modal.style.transition = 'opacity 140ms ease-out';
        modal.style.opacity = '1';
      });
      return () => window.cancelAnimationFrame(raf);
    }

    // 2. Measure final centered modal rect & invert to card origin
    modal.style.transition = 'none';
    modal.style.transform = 'none';
    const modalRect = modal.getBoundingClientRect();
    const cardRect = originRef.current;

    const initialTransform = cardRect
      ? getDeltaTransform(cardRect, modalRect)
      : 'translate3d(0, 16px, 0) scale(0.95)';

    modal.style.transform = initialTransform;
    modal.style.opacity = '0.4';
    void modal.offsetWidth; // Force layout read before animating

    // 3. Play smooth GPU-only transform + opacity deceleration
    const raf = window.requestAnimationFrame(() => {
      backdrop.style.transition = `opacity 240ms ${OPEN_EASE}`;
      backdrop.style.opacity = '1';
      modal.style.transition = `transform ${OPEN_MS}ms ${OPEN_EASE}, opacity 260ms ${OPEN_EASE}`;
      modal.style.transform = 'translate3d(0, 0, 0) scale(1, 1)';
      modal.style.opacity = '1';
    });

    return () => window.cancelAnimationFrame(raf);
  }, [mountedSlug, selectedProjectSlug]);

  const stepProject = useCallback(
    (delta: number) => {
      if (projectIndex < 0) return;
      const nextIdx = (projectIndex + delta + PROJECTS.length) % PROJECTS.length;
      const next = PROJECTS[nextIdx];
      if (next) openProject(next.slug);
    },
    [projectIndex, openProject]
  );

  // Body scroll lock preserving exact scrollY (zero jump on close) + Escape & arrow keys
  useEffect(() => {
    if (!project || !selectedProjectSlug) return;

    const savedScrollY = window.scrollY;
    const prevOverflow = document.body.style.overflow;
    const prevPosition = document.body.style.position;
    const prevTop = document.body.style.top;
    const prevLeft = document.body.style.left;
    const prevRight = document.body.style.right;
    const prevPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    document.body.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.top = `-${savedScrollY}px`;
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.documentElement.classList.add('lenis-stopped');
    const t = window.setTimeout(() => closeBtnRef.current?.focus(), 60);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        requestClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepProject(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepProject(-1);
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      document.body.style.position = prevPosition;
      document.body.style.top = prevTop;
      document.body.style.left = prevLeft;
      document.body.style.right = prevRight;
      document.body.style.paddingRight = prevPaddingRight;
      document.documentElement.classList.remove('lenis-stopped');
      window.scrollTo({ top: savedScrollY, behavior: 'instant' });
    };
  }, [project, selectedProjectSlug, requestClose, stepProject]);

  if (!project || !tabMeta || !mountedSlug) return null;

  return (
    <div
      ref={backdropRef}
      className={styles.backdrop}
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <div
        ref={modalRef}
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-modal-title"
        data-lenis-prevent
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
              onClick={requestClose}
            >
              CLOSE ×
            </button>
          </div>
        </div>

        {/* Compact 2-column body (fits one desktop screen with no scroll) */}
        <div className={styles.body} data-lenis-prevent>
          <div key={project.slug} className={styles.layout}>
            {/* LEFT COLUMN (~55%): PREVIEW.RAW + concise NOTES.LOG */}
            <div className={styles.leftCol}>
              <section className={styles.subMod} aria-label="Project preview">
                <CornerHandles />
                <span className={`${styles.modTab} ${styles.tabOrange}`}>
                  PREVIEW.RAW
                </span>

                <div className={styles.frame}>
                  {activeImage ? (
                    <div key={activeImage.src} className={styles.imgStage}>
                      <Image
                        src={activeImage.src}
                        alt={activeImage.alt}
                        fill
                        loading="eager"
                        sizes="(max-width: 767px) 100vw, 440px"
                      />
                    </div>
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
                            })
                          }
                        >
                          {String(idx + 1).padStart(2, '0')}
                          {img.caption ? ` • ${img.caption}` : ''}
                          {active && <span className={styles.tabLine} />}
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
                    <span className={styles.blockCursor} aria-hidden="true" />
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
