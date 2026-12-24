'use client';

import { useMemo, useRef, useState } from 'react';
import { SITE } from '@/data/site';
import { PROJECTS, getProjectTechFilters } from '@/data/projects';
import { ProjectCard } from '@/components/interactive/ProjectCard';
import { ScrollHeading } from '@/components/interactive/ScrollHeading';
import { ensureGsapPlugins, gsap, useGSAP } from '@/lib/motion/gsap';
import { MOTION_DURATION, MOTION_EASE } from '@/lib/motion/tokens';
import styles from './Projects.module.scss';

const INITIAL_VISIBLE_COUNT = 6;
const FILTER_THRESHOLD = 4;

export function Projects() {
  const sectionRef = useRef<HTMLElement>(null);
  const [selectedTech, setSelectedTech] = useState<string>('All');
  const [showAll, setShowAll] = useState(false);

  const showFilters = PROJECTS.length > FILTER_THRESHOLD;
  const techFilters = useMemo(
    () => (showFilters ? ['All', ...getProjectTechFilters(PROJECTS)] : []),
    [showFilters]
  );

  const filteredProjects = useMemo(() => {
    if (!showFilters || selectedTech === 'All') return PROJECTS;
    return PROJECTS.filter((p) => p.tech.includes(selectedTech));
  }, [showFilters, selectedTech]);

  const visibleProjects = useMemo(() => {
    if (showAll) return filteredProjects;
    return filteredProjects.slice(0, INITIAL_VISIBLE_COUNT);
  }, [filteredProjects, showAll]);

  const hasMore = filteredProjects.length > INITIAL_VISIBLE_COUNT;

  const activeProjects = visibleProjects.filter((p) => p.status !== 'planned');
  const plannedProjects = visibleProjects.filter((p) => p.status === 'planned');

  useGSAP(
    () => {
      ensureGsapPlugins();
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('[data-proj-reveal]', {
          y: 20,
          opacity: 0,
          duration: MOTION_DURATION.reveal,
          stagger: 0.06,
          ease: MOTION_EASE.out,
          clearProps: 'opacity,y',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 80%',
            once: true,
          },
        });
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  // Preserve consistent index numbering matching the master PROJECTS list
  const getIndexLabel = (slug: string): string => {
    const idx = PROJECTS.findIndex((p) => p.slug === slug);
    return String(idx + 1).padStart(2, '0');
  };

  return (
    <section id="projects" className="section-block" ref={sectionRef}>
      <ScrollHeading mode="chars">{SITE.projectsHeading}</ScrollHeading>

      {showFilters && (
        <div
          className={styles.filterBar}
          role="group"
          aria-label="Filter projects by technology"
        >
          {techFilters.map((tech) => {
            const active = selectedTech === tech;
            return (
              <button
                key={tech}
                type="button"
                aria-pressed={active}
                className={`${styles.filterBtn} ${
                  active ? styles.filterActive : ''
                }`}
                onClick={() => {
                  setSelectedTech(tech);
                  setShowAll(false);
                }}
              >
                {tech}
              </button>
            );
          })}
        </div>
      )}

      {visibleProjects.length === 0 ? (
        <p className={styles.emptyState}>
          No projects match &ldquo;{selectedTech}&rdquo;.
        </p>
      ) : (
        <>
          {activeProjects.length > 0 && (
            <div
              className={`${styles.activeGrid} ${
                activeProjects.length === 1 ? styles.singleGrid : ''
              }`}
            >
              {activeProjects.map((project) => (
                <ProjectCard
                  key={project.slug}
                  project={project}
                  indexLabel={getIndexLabel(project.slug)}
                />
              ))}
            </div>
          )}

          {plannedProjects.length > 0 && (
            <div className={styles.plannedGrid}>
              {plannedProjects.map((project) => (
                <ProjectCard
                  key={project.slug}
                  project={project}
                  indexLabel={getIndexLabel(project.slug)}
                />
              ))}
            </div>
          )}
        </>
      )}

      {hasMore && (
        <div className={styles.moreRow}>
          <button
            type="button"
            className={styles.moreBtn}
            onClick={() => setShowAll((prev) => !prev)}
          >
            {showAll
              ? 'Show less'
              : `Show more (${filteredProjects.length - INITIAL_VISIBLE_COUNT})`}
          </button>
        </div>
      )}
    </section>
  );
}
