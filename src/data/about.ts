export interface SkillCategory {
  key: 'languages' | 'frontend' | 'backend' | 'data' | 'tools';
  items: readonly string[];
}

export const ABOUT_MD = `I'm a developer who enjoys building things that live at the intersection of technology, creativity, and problem-solving.

I like taking ideas and turning them into real, usable products. Whether it's developing full-stack applications, experimenting with new technologies, or refining the smallest details of an interface, I enjoy the entire process of bringing something to life.

My approach to development goes beyond just making things work. I care about how a product feels, how intuitive it is to use, and the thought behind every interaction. I enjoy exploring new approaches, breaking things, solving problems, and constantly pushing myself to build better.

I'm particularly interested in full-stack development, building meaningful digital experiences, and exploring what technology can make possible.

I don't just want to write code. I want to build things worth using.`;

export const BHAVIK_JAVA = {
  fileName: 'Bhavik.java',
  name: 'Bhavik Ragit',
  location: 'Nagpur, India',
  focus: ['full-stack', 'Java', 'DSA', 'AI'] as const,
  learning: [
    'DSA in Java',
    'advanced JavaScript and React',
    'AI in web apps',
  ] as const,
  simulatedOutput: [
    '> javac Bhavik.java && java Bhavik',
    'Hey! I am Bhavik Ragit from Nagpur, India.',
    'Focus: full-stack, Java, DSA, AI.',
    'Currently learning: DSA in Java, advanced JavaScript and React, AI in web apps.',
    'Process exited with code 0 (simulated output).',
  ] as const,
} as const;

export const SKILL_CATEGORIES: readonly SkillCategory[] = [
  { key: 'languages', items: ['Java', 'JavaScript', 'C'] },
  { key: 'frontend', items: ['HTML', 'CSS', 'React', 'Tailwind'] },
  { key: 'backend', items: ['Node', 'Express', 'REST', 'JWT'] },
  { key: 'data', items: ['MongoDB', 'Cloudinary'] },
  { key: 'tools', items: ['Git', 'GitHub', 'VS Code', 'Postman', 'npm'] },
];

export const NOW_LOG_ITEMS: readonly { tag: string; text: string }[] = [
  { tag: 'INFO', text: 'DSA in Java' },
  { tag: 'INFO', text: 'advanced JavaScript and React' },
  { tag: 'INFO', text: 'AI in web apps' },
];
