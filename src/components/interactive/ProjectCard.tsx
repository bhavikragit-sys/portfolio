'use client';

import Image from 'next/image';
import type { ProjectEntry } from '@/data/projects';
import { usePortfolioUi } from './ResumeContext';
import { useCompanion } from './CompanionContext';
import styles from './ProjectCard.module.scss';

interface ProjectCardProps {
  project: ProjectEntry;
  indexLabel: string;
}

export function ProjectCard({ project, indexLabel }: ProjectCardProps) {
  const { openProject } = usePortfolioUi();
  const { emit } = useCompanion();

  const handleOpen = () => {
    emit({
      type: 'project',
      action: 'open',
      title: project.title,
      status: project.status,
      firstTech: project.tech[0],
    });
    openProject(project.slug);
  };

  const handleHover = () => {
    emit({
      type: 'project',
      action: 'hover',
      title: project.title,
      status: project.status,
      firstTech: project.tech[0],
    });
  };

  if (project.status === 'planned') {
    return (
      <button
        type="button"
        className={styles.plannedCard}
        onClick={handleOpen}
        onMouseEnter={handleHover}
        data-proj-reveal
      >
        <span className={styles.plannedMeta}>
          <span>{indexLabel}, planned</span>
          <span>details →</span>
        </span>
        <h3>{project.title}</h3>
        <span>{project.summary}</span>
      </button>
    );
  }

  const cover = project.images[0];
  const visibleTech = project.tech.slice(0, 5);
  const extraTechCount = Math.max(0, project.tech.length - visibleTech.length);
  const hasLinks = Boolean(project.liveUrl || project.githubUrl);

  return (
    <article
      className={styles.card}
      role="button"
      tabIndex={0}
      aria-label={`Open ${project.title} project details`}
      onClick={handleOpen}
      onMouseEnter={handleHover}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleOpen();
        }
      }}
      data-proj-reveal
    >
      <div
        className={`${styles.media} ${cover?.contain ? styles.mediaContain : ''}`}
      >
        <div className={styles.badges}>
          <span className={styles.statusBadge}>
            <i
              className={
                project.status === 'live' ? styles.dotLive : styles.dotBuilding
              }
              aria-hidden="true"
            />
            {project.status}
          </span>
          {project.featured && (
            <span className={styles.featuredTag}>Featured</span>
          )}
        </div>

        {cover ? (
          <Image
            src={cover.src}
            alt={cover.alt}
            fill
            sizes="(max-width: 860px) 100vw, 480px"
          />
        ) : (
          <div className={styles.placeholder}>
            <strong>{project.title}</strong>
            <span>preview coming soon</span>
          </div>
        )}
      </div>

      <div className={styles.body}>
        <div className={styles.head}>
          <h3>{project.title}</h3>
          <span className={styles.index}>{indexLabel}</span>
        </div>

        <p className={styles.summary}>{project.summary}</p>

        {visibleTech.length > 0 && (
          <div className={styles.techRow}>
            {visibleTech.map((tag) => (
              <span key={tag} className={styles.techChip}>
                {tag}
              </span>
            ))}
            {extraTechCount > 0 && (
              <span className={styles.techChip}>+{extraTechCount}</span>
            )}
          </div>
        )}

        <div className={styles.footer}>
          {hasLinks && (
            <div className={styles.links}>
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                >
                  Live ↗
                </a>
              )}
              {project.githubUrl && (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                >
                  GitHub
                </a>
              )}
            </div>
          )}
          <span className={styles.detailsHint}>Details →</span>
        </div>
      </div>
    </article>
  );
}
