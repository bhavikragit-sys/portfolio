export type ProjectStatus = 'live' | 'building' | 'planned';

export interface ProjectImage {
  src: string;
  alt: string;
  caption?: string;
  /** Use object-fit: contain for tall/mobile screenshots */
  contain?: boolean;
}

export interface ProjectEntry {
  slug: string;
  title: string;
  summary: string;
  status: ProjectStatus;
  featured: boolean;
  tech: readonly string[];
  images: readonly ProjectImage[];
  liveUrl?: string;
  githubUrl?: string;
  details: {
    problem: string;
    whatIBuilt: string;
    highlights?: readonly string[];
  };
}

/**
 * Single source of truth for all portfolio projects.
 * Adding a project requires only a new entry here and optional images in public/projects/.
 */
export const PROJECTS: readonly ProjectEntry[] = [
  {
    slug: 'stayora',
    title: 'STAYORA',
    summary: 'Rentals, from browsing to booking.',
    status: 'live',
    featured: true,
    tech: [
      'MongoDB',
      'Express',
      'React',
      'Node',
      'JWT',
      'Cloudinary',
      'Zod',
      'Helmet',
    ],
    images: [
      {
        src: '/projects/stayora-listings.png',
        alt: 'STAYORA home and discovery page screenshot',
        caption: 'Home & discovery',
        contain: false,
      },
      {
        src: '/projects/stayora-explore-mob.png',
        alt: 'STAYORA mobile listings search screenshot',
        caption: 'Listings search',
        contain: true,
      },
      {
        src: '/projects/stayora-property.png',
        alt: 'STAYORA property details page screenshot',
        caption: 'Property details',
        contain: true,
      },
    ],
    liveUrl: 'https://stayora-chi.vercel.app',
    githubUrl: 'https://github.com/bhavikragit-sys',
    details: {
      problem:
        'Rental platforms need a clean end-to-end flow that connects property discovery, secure user sessions, bookings, and reviews without exposing sensitive auth tokens or unvalidated inputs.',
      whatIBuilt:
        'A full-stack MERN rental platform with HTTP-only JWT cookie authentication, validated REST APIs using Zod, Helmet security headers, rate limiting, Cloudinary media hosting, property listings, reservations, and guest reviews.',
      highlights: [
        'JWT sessions stored in HTTP-only cookies',
        'Zod payload validation, Helmet headers, and rate limiting',
        'Cloudinary-hosted property imagery for lean API responses',
        'Responsive desktop and mobile browsing-to-booking flow',
      ],
    },
  },
  {
    slug: 'craveit',
    title: 'CRAVEIT',
    summary: 'Discover food places through reels.',
    status: 'planned',
    featured: false,
    tech: [],
    images: [],
    details: {
      problem:
        'Finding new local food spots through static text lists makes it hard to judge the vibe, dishes, and atmosphere before visiting.',
      whatIBuilt:
        'Planned: a short-form reel discovery experience focused on exploring local food places.',
    },
  },
  {
    slug: 'tark',
    title: 'TARK',
    summary: 'An app for trading and financial markets.',
    status: 'planned',
    featured: false,
    tech: [],
    images: [],
    details: {
      problem:
        'Tracking trading ideas and market context often gets split across noisy tools and spreadsheets.',
      whatIBuilt:
        'Planned: a focused application for trading workflows and financial markets.',
    },
  },
  {
    slug: 'evolv',
    title: 'EVOLV',
    summary: 'Habits, goals and progress tracking.',
    status: 'planned',
    featured: false,
    tech: [],
    images: [],
    details: {
      problem:
        'Staying consistent with habits and long-term goals is easier when daily actions connect directly to visible progress.',
      whatIBuilt:
        'Planned: a minimal workspace for habits, goals, and progress tracking.',
    },
  },
];

export function getFeaturedProjects(): ProjectEntry[] {
  return PROJECTS.filter((p) => p.featured);
}

export function getProjectBySlug(slug: string): ProjectEntry | undefined {
  return PROJECTS.find((p) => p.slug === slug);
}

export function getProjectTechFilters(
  list: readonly ProjectEntry[] = PROJECTS
): string[] {
  const seen = new Set<string>();
  for (const project of list) {
    for (const tag of project.tech) {
      if (tag.trim()) seen.add(tag.trim());
    }
  }
  return [...seen].sort((a, b) => a.localeCompare(b));
}
