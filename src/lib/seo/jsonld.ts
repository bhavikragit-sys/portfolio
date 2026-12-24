import { SITE, getSiteUrl } from '@/data/site';
import { CERTIFICATES, EDUCATION_ENTRIES } from '@/data/education';
import { PROJECTS } from '@/data/projects';

export function buildPortfolioJsonLd() {
  const siteUrl = getSiteUrl();
  const personId = `${siteUrl}/#person`;

  const projectNodes = PROJECTS.filter((p) => p.status !== 'planned').map(
    (project) => ({
      '@type': 'SoftwareSourceCode',
      '@id': `${siteUrl}/#project-${project.slug}`,
      name: project.title,
      description: `${project.summary} ${project.details.whatIBuilt}`,
      ...(project.githubUrl ? { codeRepository: project.githubUrl } : {}),
      ...(project.liveUrl ? { url: project.liveUrl } : {}),
      programmingLanguage: [...project.tech],
      author: { '@id': personId },
    })
  );

  const alumniOf = EDUCATION_ENTRIES.map((edu) => ({
    '@type': 'EducationalOrganization',
    name: edu.institution,
    description: `${edu.qualification} (${edu.period})${
      edu.current ? ' — current' : ''
    }`,
  }));

  const credentials = CERTIFICATES.map((cert) => ({
    '@type': 'EducationalOccupationalCredential',
    name: cert.title,
    recognizedBy: {
      '@type': 'Organization',
      name: cert.issuer,
    },
  }));

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ProfilePage',
        '@id': `${siteUrl}/#profilepage`,
        url: siteUrl,
        name: SITE.pageTitle,
        description: SITE.pageDescription,
        mainEntity: { '@id': personId },
      },
      {
        '@type': 'Person',
        '@id': personId,
        name: SITE.fullName,
        alternateName: SITE.firstName,
        jobTitle: 'Full-Stack Developer & Computer Science Engineering Student',
        description: SITE.hero.paragraphs.join(' '),
        email: `mailto:${SITE.email}`,
        url: siteUrl,
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Nagpur',
          addressCountry: 'IN',
        },
        alumniOf,
        hasCredential: credentials,
        sameAs: [SITE.links.github, SITE.links.linkedin, SITE.links.leetcode],
        knowsAbout: [
          'Full-stack web development',
          'Java',
          'Data Structures and Algorithms',
          'JavaScript',
          'React',
          'Node.js',
          'Express',
          'MongoDB',
          'AI in web apps',
        ],
      },
      ...projectNodes,
    ],
  };
}
