export interface SkillCategory {
  key: 'languages' | 'frontend' | 'backend' | 'data' | 'tools';
  items: readonly string[];
}

export const ABOUT_MD = `# Bhavik Ragit
// B.Tech CSE '29 · YCCE Nagpur · full-stack & Java/DSA

I build fast, tactile web products with the \`MERN\` stack and care deeply about clean interfaces that feel intentional.

## What I'm building
- **Tark** — paper-trading platform with clean market & order workflows
- **Craveit** — reel-based food ordering app with \`Node/Express\` backend
- **Ascend** — personal tracker for habits, goals, and steady progress
- **STAYORA** — live full-stack rental platform (JWT cookies, Zod, Cloudinary)

## How I work
I prefer shipping small, working slices over bloated specs. Most days I'm split between \`Java\` / \`DSA\` practice and refining full-stack architecture in \`React\`, \`Express\`, and \`MongoDB\`.

// always down to talk web apps, Java/DSA, or practical AI`;

export const BHAVIK_JAVA = {
  fileName: 'Bhavik.java',
  name: 'Bhavik Ragit',
  location: 'Nagpur, India',
  college: "YCCE Nagpur · B.Tech CSE '29",
  focus: ['MERN', 'Java', 'DSA', 'clean UI'] as const,
  learning: [
    'DSA in Java',
    'advanced JavaScript and React',
    'AI in web apps',
  ] as const,
  simulatedOutput: [
    '> javac Bhavik.java && java Bhavik',
    "Bhavik Ragit — B.Tech CSE '29 @ YCCE Nagpur",
    'Stack: MERN (MongoDB, Express, React, Node) + Java/DSA',
    'Building: Tark, Craveit, Ascend (and maintaining STAYORA)',
    'Process exited with code 0.',
  ] as const,
} as const;

export const SKILL_CATEGORIES: readonly SkillCategory[] = [
  { key: 'languages', items: ['Java', 'JavaScript', 'C'] },
  { key: 'frontend', items: ['HTML', 'CSS', 'React', 'Tailwind'] },
  { key: 'backend', items: ['Node', 'Express', 'REST', 'JWT'] },
  { key: 'data', items: ['MongoDB', 'Cloudinary'] },
  { key: 'tools', items: ['Git', 'GitHub', 'VS Code', 'Postman', 'npm'] },
];

export const SKILL_USAGE: Record<string, string> = {
  Java: 'Daily DSA practice, OOP fundamentals & problem-solving logs.',
  JavaScript: 'Core language across React UIs, Node/Express APIs & animations.',
  C: 'CS coursework fundamentals, pointers, and memory basics at YCCE.',
  HTML: 'Semantic markup, accessible forms, dialogs, and landmarks.',
  CSS: 'SCSS modules, drafting-grid layouts, and responsive typography.',
  React: 'Used in: STAYORA UI, Tark workspace, Craveit & this portfolio.',
  Tailwind: 'Rapid responsive UI prototyping and utility styling.',
  Node: 'Used in: Craveit backend & STAYORA API server runtime.',
  Express: 'Used in: Craveit backend (Node/Express API) & STAYORA REST API.',
  REST: 'Structured endpoints with Zod validation across MERN projects.',
  JWT: 'Used in: STAYORA HTTP-only cookie authentication sessions.',
  MongoDB: 'Used in: STAYORA bookings/listings & portfolio activity cache.',
  Cloudinary: 'Used in: STAYORA property image uploads and delivery.',
  Git: 'Version control across Tark, Craveit, Ascend & coursework.',
  GitHub: 'Source hosting, PR history & live contribution helix data.',
  'VS Code': 'Primary daily editor with TypeScript, ESLint & Prettier.',
  Postman: 'Testing REST routes, auth cookies, and Zod error payloads.',
  npm: 'Dependency management and build/lint/typecheck scripts.',
};

export const NOW_LOG_UPDATED = '24 Dec 2026';

export const NOW_LOG_ITEMS: readonly { tag: string; text: string }[] = [
  { tag: 'BUILD', text: 'Tark — paper-trading UI & order flow logic' },
  { tag: 'BUILD', text: 'Craveit — reel-based food ordering API (Node/Express)' },
  { tag: 'BUILD', text: 'Ascend — personal habit & goal tracker' },
  { tag: 'STUDY', text: 'DSA in Java & advanced React patterns' },
  { tag: 'EXPLR', text: 'Practical AI workflows in full-stack web apps' },
];
