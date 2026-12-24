import { SITE, getSiteUrl } from '@/data/site';
import { ABOUT_MD, NOW_LOG_ITEMS, SKILL_CATEGORIES } from '@/data/about';
import { CERTIFICATES, EDUCATION_ENTRIES } from '@/data/education';
import { PROJECTS, getFeaturedProjects } from '@/data/projects';

export function buildLlmsTxt(): string {
  const url = getSiteUrl();
  const featured = getFeaturedProjects()[0];
  const currentEdu =
    EDUCATION_ENTRIES.find((e) => e.current) ?? EDUCATION_ENTRIES[0];
  const eduLine = currentEdu
    ? `${currentEdu.qualification}, ${currentEdu.institution} (${currentEdu.period})`
    : SITE.educationFull;
  const featuredLine = featured
    ? `\n- Featured project: ${featured.title} — ${featured.summary}`
    : '';

  return `# ${SITE.fullName}

> ${SITE.pageDescription}

## Overview
- Location: ${SITE.location}
- Education: ${eduLine}
- Focus: Full-stack development, Java, DSA and AI${featuredLine}

## Links
- Portfolio: ${url}
- Full profile (Markdown): ${url}/llms-full.txt
- Mirror (Markdown): ${url}/index.md
- GitHub: ${SITE.links.github}
- LinkedIn: ${SITE.links.linkedin}
- LeetCode: ${SITE.links.leetcode}
- Email: mailto:${SITE.email}
`;
}

export function buildFullMarkdownProfile(): string {
  const url = getSiteUrl();
  const active = PROJECTS.filter((p) => p.status !== 'planned');
  const planned = PROJECTS.filter((p) => p.status === 'planned');

  const activeBlock = active
    .map((p, idx) => {
      const lines = [
        `### ${String(idx + 1).padStart(2, '0')}. ${p.title}`,
        p.summary,
        `- **Status:** ${p.status}`,
      ];
      if (p.tech.length > 0) lines.push(`- **Tech:** ${p.tech.join(', ')}`);
      if (p.liveUrl) lines.push(`- **Live:** ${p.liveUrl}`);
      if (p.githubUrl) lines.push(`- **GitHub:** ${p.githubUrl}`);
      lines.push(`- **Problem:** ${p.details.problem}`);
      lines.push(`- **What I built:** ${p.details.whatIBuilt}`);
      return lines.join('\n');
    })
    .join('\n\n');

  const plannedLines = planned
    .map((p, idx) => {
      const num = String(active.length + idx + 1).padStart(2, '0');
      return `- **${num}, planned — ${p.title}:** ${p.summary}`;
    })
    .join('\n');

  const skillLines = SKILL_CATEGORIES.map(
    (cat) => `- **${cat.key}:** ${cat.items.join(', ')}`
  ).join('\n');

  const nowLines = NOW_LOG_ITEMS.map((item) => `- ${item.text}`).join('\n');

  const eduLines = EDUCATION_ENTRIES.map(
    (e) =>
      `- **${e.period}${e.current ? ' (current)' : ''}:** ${e.qualification}, ${e.institution}`
  ).join('\n');

  const certLines = CERTIFICATES.map(
    (c) =>
      `- **${c.issuer}:** ${c.title}${c.dateLabel ? ` (${c.dateLabel})` : ''}`
  ).join('\n');

  return `# ${SITE.fullName}

${SITE.hero.greeting} — ${SITE.role} based in ${SITE.location}.

${SITE.hero.paragraphs.join('\n\n')}

## Projects

${activeBlock}
${planned.length > 0 ? `\n### Planned Projects\n${plannedLines}` : ''}

## Education
${eduLines}

## Certificates
${certLines}

## About

${ABOUT_MD}

### Skills
${skillLines}

### Currently learning
${nowLines}

## Contact
- **Email:** ${SITE.email}
- **GitHub:** ${SITE.links.github}
- **LinkedIn:** ${SITE.links.linkedin}
- **LeetCode:** ${SITE.links.leetcode}
- **Portfolio URL:** ${url}

---
${SITE.location}. © ${SITE.copyrightYear} ${SITE.fullName}
`;
}
