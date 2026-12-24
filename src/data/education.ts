export interface EducationEntry {
  id: string;
  period: string;
  qualification: string;
  institution: string;
  current?: boolean;
}

export interface CertificateEntry {
  id: string;
  title: string;
  issuer: string;
  /** Optional date label. Omit until ready to display. */
  dateLabel?: string;
}

/**
 * Single source of truth for education history (newest first).
 * Used by Journey Education block, About, Resume dialog, JSON-LD, and Markdown routes.
 */
export const EDUCATION_ENTRIES: readonly EducationEntry[] = [
  {
    id: 'ycce-btech',
    period: '2025–2029',
    qualification: 'B.Tech CSE',
    institution: 'Yeshwantrao Chavan College of Engineering',
    current: true,
  },
  {
    id: 'class-12',
    period: '2025',
    qualification: 'Class 12, 82%',
    institution: 'Adarsh Sanskar Vidyalaya, Nagpur',
  },
  {
    id: 'class-10',
    period: '2023',
    qualification: 'Class 10, 84%',
    institution: 'Kendriya Vidyalaya VSN, Nagpur',
  },
];

export const CERTIFICATES: readonly CertificateEntry[] = [
  {
    id: 'nptel-bd',
    title: 'Business Development from Start to Scale',
    issuer: 'NPTEL',
  },
];
