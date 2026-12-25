export interface NavItem {
  id: 'home' | 'projects' | 'about' | 'journey' | 'contact';
  label: string;
}

export const SITE = {
  fullName: 'Bhavik Ragit',
  firstName: 'Bhavik',
  role: 'full-stack developer',
  pageTitle: 'Bhavik Ragit · Full-Stack & AI',
  pageDescription:
    'Software developer based in Nagpur building full-stack web applications with clean architecture and deliberate interface details.',
  location: 'Nagpur, India',
  timezone: 'Asia/Kolkata',
  educationShort: 'YCCE ’29',
  educationFull: 'YCCE, B.Tech CSE, 2025–2029',
  email: 'bhavikragit@gmail.com',
  emailSubject: 'Hello Bhavik',
  copyrightYear: 2026,
  links: {
    github: 'https://github.com/bhavikragit-sys',
    githubHandle: 'bhavikragit-sys',
    linkedin: 'https://www.linkedin.com/in/bhavik-ragit-128b8438a/',
    leetcode: 'https://leetcode.com/u/dev_bhavikk/',
    leetcodeHandle: 'dev_bhavikk',
  },
  hero: {
    greeting: "Hi, I'm Bhavik",
    paragraphs: [
      'I build web applications that aim to stay straightforward under the hood and deliberate on screen.',
      'Most of my attention goes toward clean architecture, readable code, and the small interface decisions that make software easier to trust and use.',
    ],
    orbHint: 'drag to turn, click to reshape',
    orbAriaLabel:
      '3D shape made of dots. Drag to turn, click or press Enter to change it.',
  },
  stamp: {
    ringText: 'FULL STACK · JAVA · DSA · AI · RESUME ·',
    centerText: 'RESUME',
    ariaLabel: 'Download resume (PDF)',
  },
  resumeUrl: '/resume.pdf',
  resumeFileName: 'Bhavik_Ragit_Resume.pdf',
  nav: [
    { id: 'home', label: 'Home' },
    { id: 'projects', label: 'Projects' },
    { id: 'about', label: 'About' },
    { id: 'journey', label: 'Journey' },
    { id: 'contact', label: 'Contact' },
  ] as readonly NavItem[],
  projectsHeading: 'Projects',
  about: {
    heading: 'About',
    leetcodeLabel: 'My LeetCode',
  },
  contact: {
    heading: 'Get in touch',
    intro:
      "Have an interesting role, a collaboration in mind, or an idea worth discussing? Send a note—I'm always glad to hear about thoughtful work and good problems to solve.",
    codeSnippet: `while (stuck) {\n  read();\n  dryRun();\n  tryAgain();\n}`,
    formHeading: 'Send a note',
    privacyNote: 'Your details are used only to reply.',
  },
  resume: {
    name: 'Bhavik Ragit',
    summary:
      'Computer Science Engineering student and aspiring full-stack developer. YCCE Nagpur, B.Tech, 2025–2029.',
    skillsLine: 'Java, JavaScript, C, React, Node, Express, MongoDB, Git.',
    contactLine1: 'bhavikragit@gmail.com',
    contactLine2: 'github.com/bhavikragit-sys',
  },
} as const;

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}
