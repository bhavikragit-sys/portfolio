export type ProjectStatus = 'live' | 'building' | 'planned';

export interface ProjectImage {
  src: string;
  alt: string;
  caption?: string;
  /** Use object-fit: contain for tall/mobile screenshots */
  contain?: boolean;
}

export interface ProjectTimelineStep {
  phase: string;
  title: string;
  description: string;
  state: 'done' | 'active' | 'upcoming';
  /** Optional date label. Omit if not set. */
  date?: string;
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
  timeline?: readonly ProjectTimelineStep[];
}

/**
 * Single source of truth for all portfolio projects.
 * Adding a project requires only a new entry here and optional images in public/projects/.
 */
export const PROJECTS: readonly ProjectEntry[] = [
  {
    slug: 'stayora',
    title: 'STAYORA: Rentals, from Browsing to Booking',
    summary:
      'End-to-end rental discovery and booking platform built with HTTP-only session cookies, validated inputs, and hosted media.',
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
        'Rental apps need listing search, authentication, reservations, and reviews to work together without leaking session tokens to client-side scripts or trusting unvalidated payloads.',
      whatIBuilt:
        'Built the full discovery-to-booking stack around HTTP-only JWT cookies so auth tokens stay out of browser storage, Zod schemas to reject malformed requests before database writes, and Cloudinary to keep API payloads light.',
      highlights: [
        'JWT sessions stored in HTTP-only cookies',
        'Zod payload validation, Helmet headers, and rate limiting',
        'Cloudinary-hosted property imagery for lean API responses',
        'Responsive desktop and mobile browsing-to-booking flow',
      ],
    },
    timeline: [
      {
        phase: '01 · Planning & Schema',
        title: 'Data modeling & user flows',
        description:
          'Mapped the browsing-to-booking journey and designed MongoDB collections for users, listings, reservations, and reviews.',
        state: 'done',
      },
      {
        phase: '02 · Backend API',
        title: 'REST endpoints & cookie auth',
        description:
          'Built Node + Express routes with HTTP-only JWT cookie sessions, Zod payload validation, and Cloudinary image uploads.',
        state: 'done',
      },
      {
        phase: '03 · Frontend UI',
        title: 'Discovery, search & property pages',
        description:
          'Implemented responsive React screens for home discovery, mobile listings search, detailed property views, and booking flows.',
        state: 'done',
      },
      {
        phase: '04 · Hardening & Launch',
        title: 'Security headers & deployment',
        description:
          'Added Helmet headers, rate limiting, and deployed the live application to Vercel.',
        state: 'done',
      },
    ],
  },
  {
    slug: 'craveit',
    title: 'CRAVEIT: Discover Food Places Through Reels',
    summary:
      'Vertical reel feed for browsing local food spots when static lists fall short.',
    status: 'planned',
    featured: false,
    tech: ['Planned', 'Short-form Video', 'Discovery UX'],
    images: [],
    details: {
      problem:
        'Finding new local food spots through static text lists makes it hard to judge the vibe, dishes, and atmosphere before visiting.',
      whatIBuilt:
        'Planned: a short-form reel discovery experience focused on exploring local food places.',
    },
    timeline: [
      {
        phase: '01 · Concept',
        title: 'Problem framing & scope',
        description:
          'Defined the core reel-first browsing idea to evaluate dishes and atmosphere faster than text lists.',
        state: 'done',
      },
      {
        phase: '02 · Design',
        title: 'Wireframes & feed flow',
        description:
          'Upcoming: layout for vertical video cards, quick place details, and saved spots.',
        state: 'upcoming',
      },
      {
        phase: '03 · Build',
        title: 'Media pipeline & frontend',
        description:
          'Upcoming: build the core discovery feed, backend API, and responsive mobile player.',
        state: 'upcoming',
      },
      {
        phase: '04 · Launch',
        title: 'Testing & release',
        description: 'Upcoming: polish performance and ship the first version.',
        state: 'upcoming',
      },
    ],
  },
  {
    slug: 'tark',
    title: 'TARK: App for Trading & Financial Markets',
    summary:
      'Calm workspace for tracking market notes and simulated order flows in one place.',
    status: 'planned',
    featured: false,
    tech: ['Planned', 'Markets', 'Workspace UI'],
    images: [],
    details: {
      problem:
        'Tracking trading ideas and market context often gets split across noisy tools and spreadsheets.',
      whatIBuilt:
        'Planned: a focused application for trading workflows and financial markets.',
    },
    timeline: [
      {
        phase: '01 · Concept',
        title: 'Workflow definition',
        description:
          'Identified the goal of consolidating market context and trading notes in one clean interface.',
        state: 'done',
      },
      {
        phase: '02 · Design',
        title: 'Information architecture',
        description:
          'Upcoming: design calm, readable screens for tracking views and ideas.',
        state: 'upcoming',
      },
      {
        phase: '03 · Build',
        title: 'Core app & data layer',
        description: 'Upcoming: implement backend models and interactive UI.',
        state: 'upcoming',
      },
      {
        phase: '04 · Launch',
        title: 'Review & release',
        description: 'Upcoming: refine usability and publish.',
        state: 'upcoming',
      },
    ],
  },
  {
    slug: 'evolv',
    title: 'EVOLV: Habits, Goals & Progress Tracking',
    summary:
      'Low-friction daily tracker tying small routines directly to visible long-term progress.',
    status: 'planned',
    featured: false,
    tech: ['Planned', 'Productivity', 'Progress UI'],
    images: [],
    details: {
      problem:
        'Staying consistent with habits and long-term goals is easier when daily actions connect directly to visible progress.',
      whatIBuilt:
        'Planned: a minimal workspace for habits, goals, and progress tracking.',
    },
    timeline: [
      {
        phase: '01 · Concept',
        title: 'Goal & habit loop',
        description:
          'Scoped a distraction-free model linking daily habits directly to milestone progress.',
        state: 'done',
      },
      {
        phase: '02 · Design',
        title: 'Check-in & streak UI',
        description: 'Upcoming: design simple daily check-ins and progress summaries.',
        state: 'upcoming',
      },
      {
        phase: '03 · Build',
        title: 'Full-stack implementation',
        description: 'Upcoming: build API, persistence, and responsive dashboard.',
        state: 'upcoming',
      },
      {
        phase: '04 · Launch',
        title: 'Polish & release',
        description: 'Upcoming: test daily workflows and ship.',
        state: 'upcoming',
      },
    ],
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
