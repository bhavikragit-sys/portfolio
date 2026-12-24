'use client';

import Image from 'next/image';
import type { ProjectEntry } from '@/data/projects';
import { usePortfolioUi } from './ResumeContext';
import styles from './ProjectCard.module.scss';

interface ProjectCardProps {
  project: ProjectEntry;
  indexLabel: string;
}

function PlannedBlueprint({ title, slug }: { title: string; slug: string }) {
  return (
    <div className={styles.blueprint} aria-hidden="true">
      <div className={styles.bpTop}>
        <span className={styles.bpPill} />
        <span className={styles.bpChip}>{slug.toUpperCase()}</span>
        <span className={styles.bpDot} />
      </div>
      <div className={styles.bpBody}>
        <div className={styles.bpMainCard}>
          <span className={styles.bpBarWide} />
          <span className={styles.bpBarMid} />
          <strong className={styles.bpTitle}>{title.split(':')[0]}</strong>
        </div>
        <div className={styles.bpSideCol}>
          <span className={styles.bpTile} />
          <span className={styles.bpTileAccent} />
        </div>
      </div>
      <div className={styles.bpFooter}>
        <span className={styles.bpTrack}>
          <i />
        </span>
        <span className={styles.bpMiniPill} />
      </div>
    </div>
  );
}

export function ProjectCard({ project, indexLabel }: ProjectCardProps) {
  const { openProject } = usePortfolioUi();

  const handleOpen = () => {
    openProject(project.slug);
  };

  const statusTag =
    project.status === 'live'
      ? null
      : project.status === 'building'
        ? '[ WIP ]'
        : '[ PLANNED ]';

  const hasTriptych = project.images.length >= 3;
  const singleCover = project.images[0];

  return (
    <article
      className={styles.item}
      role="button"
      tabIndex={0}
      aria-label={`Open ${project.title} details and timeline`}
      onClick={handleOpen}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleOpen();
        }
      }}
      data-proj-reveal
    >
      {/* Visual showcase directly on the drafting grid */}
      <div className={styles.showcase}>
        {hasTriptych ? (
          <div className={styles.triptych}>
            {project.images.slice(0, 3).map((img) => (
              <div
                key={img.src}
                className={`${styles.phoneFrame} ${
                  img.contain ? styles.frameContain : ''
                }`}
              >
                <Image
                  src={img.src}
                  alt={img.alt}
                  fill
                  sizes="(max-width: 767px) 32vw, (max-width: 1099px) 16vw, 120px"
                />
              </div>
            ))}
          </div>
        ) : singleCover ? (
          <div
            className={`${styles.singleFrame} ${
              singleCover.contain ? styles.frameContain : ''
            }`}
          >
            <Image
              src={singleCover.src}
              alt={singleCover.alt}
              fill
              sizes="(max-width: 767px) 100vw, (max-width: 1099px) 50vw, 340px"
            />
          </div>
        ) : (
          <PlannedBlueprint title={project.title} slug={project.slug} />
        )}
      </div>

      {/* Reference-style minimal meta + title + comma-separated skills */}
      <div className={styles.meta}>
        <div className={styles.indexRow}>
          <span className={styles.index}>{indexLabel}</span>
          {statusTag && <span className={styles.statusTag}>{statusTag}</span>}
          {project.status === 'live' && (
            <span className={styles.liveTag}>
              <i aria-hidden="true" />
              LIVE
            </span>
          )}
        </div>

        <h3 className={styles.title}>{project.title}</h3>

        {project.tech.length > 0 && (
          <p className={styles.skillsLine}>{project.tech.join(', ')}</p>
        )}
      </div>
    </article>
  );
}
