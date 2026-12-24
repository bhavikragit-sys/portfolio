import { ImageResponse } from 'next/og';
import { SITE } from '@/data/site';
import { getFeaturedProjects } from '@/data/projects';

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = 'image/png';

export default function OpenGraphImage() {
  const leadProject = getFeaturedProjects()[0];
  const badgeText = leadProject
    ? `${leadProject.title} · ${leadProject.status.toUpperCase()}`
    : 'FULL-STACK · WEB';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#080808',
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
          color: '#ece9e1',
          padding: '72px 80px',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              width: 18,
              height: 18,
              backgroundColor: '#ff2b24',
            }}
          />
          <span
            style={{
              fontSize: 22,
              color: '#8d8a84',
              letterSpacing: '0.06em',
            }}
          >
            ~ / portfolio
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ fontSize: 64, fontWeight: 600, lineHeight: 1.1 }}>
            {SITE.fullName}
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: 30,
              color: '#8d8a84',
              maxWidth: 880,
            }}
          >
            {`Full-stack development, Java, DSA and AI · ${SITE.location}`}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 20,
            color: '#ff2b24',
            borderTop: '1px solid rgba(255,255,255,0.12)',
            paddingTop: 24,
          }}
        >
          <span>{SITE.educationFull}</span>
          <span>{badgeText}</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
