import { ImageResponse } from 'next/og';
import { SITE, getSiteUrl } from '@/data/site';

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = 'image/png';

async function loadGoogleFont(
  family: string,
  weight: number
): Promise<ArrayBuffer | null> {
  try {
    const cssRes = await fetch(
      `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}&display=swap`,
      {
        headers: {
          // Request TTF format so satori/next/og can parse it directly
          'User-Agent':
            'Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1',
        },
        signal: AbortSignal.timeout(4000),
      }
    );
    if (!cssRes.ok) return null;
    const css = await cssRes.text();
    const match = css.match(/src:\s*url\(([^)]+)\)\s*format\(['"](?:truetype|opentype)['"]\)/);
    const fontUrl = match?.[1];
    if (!fontUrl) return null;
    const fontRes = await fetch(fontUrl, { signal: AbortSignal.timeout(4000) });
    if (!fontRes.ok) return null;
    return await fontRes.arrayBuffer();
  } catch {
    return null;
  }
}

export default async function OpenGraphImage() {
  const [sansBold, sansRegular, monoMed] = await Promise.all([
    loadGoogleFont('Space Grotesk', 700),
    loadGoogleFont('Space Grotesk', 400),
    loadGoogleFont('JetBrains Mono', 500),
  ]);

  const fonts: NonNullable<ConstructorParameters<typeof ImageResponse>[1]>['fonts'] = [];
  if (sansBold) {
    fonts.push({ name: 'Space Grotesk', data: sansBold, weight: 700, style: 'normal' });
  }
  if (sansRegular) {
    fonts.push({ name: 'Space Grotesk', data: sansRegular, weight: 400, style: 'normal' });
  }
  if (monoMed) {
    fonts.push({ name: 'JetBrains Mono', data: monoMed, weight: 500, style: 'normal' });
  }

  const host = (() => {
    try {
      return new URL(getSiteUrl()).host;
    } catch {
      return 'bhavikragit.vercel.app';
    }
  })();

  const sansFamily = sansBold ? '"Space Grotesk", sans-serif' : 'sans-serif';
  const monoFamily = monoMed ? '"JetBrains Mono", monospace' : 'monospace';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#0a0a0a',
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.055) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.055) 1px, transparent 1px)',
          backgroundSize: '30px 30px',
          padding: '54px',
          color: '#ece9e1',
          fontFamily: sansFamily,
        }}
      >
        {/* Crisp outer drafting frame with subtle + corner marks */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            border: '1px solid rgba(255,255,255,0.2)',
            backgroundColor: 'rgba(10,10,10,0.72)',
            padding: '64px 72px',
          }}
        >
          {/* Corner crosshairs (+) matching homepage/404 drafting grid */}
          <span
            style={{
              position: 'absolute',
              top: -15,
              left: -8,
              fontFamily: monoFamily,
              fontSize: 24,
              color: 'rgba(236,233,225,0.65)',
            }}
          >
            +
          </span>
          <span
            style={{
              position: 'absolute',
              top: -15,
              right: -8,
              fontFamily: monoFamily,
              fontSize: 24,
              color: 'rgba(236,233,225,0.65)',
            }}
          >
            +
          </span>
          <span
            style={{
              position: 'absolute',
              bottom: -14,
              left: -8,
              fontFamily: monoFamily,
              fontSize: 24,
              color: 'rgba(236,233,225,0.65)',
            }}
          >
            +
          </span>
          <span
            style={{
              position: 'absolute',
              bottom: -14,
              right: -8,
              fontFamily: monoFamily,
              fontSize: 24,
              color: 'rgba(236,233,225,0.65)',
            }}
          >
            +
          </span>

          {/* Left focal wordmark — large & bold for mobile WhatsApp thumbnails */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              gap: 22,
              maxWidth: 660,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: '50%',
                  backgroundColor: '#ff2b24',
                }}
              />
              <span
                style={{
                  fontFamily: monoFamily,
                  fontSize: 22,
                  color: '#a6a29a',
                  letterSpacing: '0.06em',
                }}
              >
                {host}
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                fontSize: 102,
                fontWeight: 700,
                lineHeight: 0.98,
                letterSpacing: '-0.04em',
                color: '#ece9e1',
              }}
            >
              <span>{SITE.firstName}</span>
              <span>Ragit</span>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 18,
                marginTop: 6,
              }}
            >
              <div
                style={{
                  width: 44,
                  height: 4,
                  backgroundColor: '#ff2b24',
                }}
              />
              <span
                style={{
                  fontSize: 32,
                  fontWeight: 400,
                  color: '#c8c4bc',
                  letterSpacing: '-0.015em',
                }}
              >
                Web apps, interfaces &amp; code.
              </span>
            </div>
          </div>

          {/* Right visual anchor: crisp pixel-art B monogram + red dot */}
          <div
            style={{
              position: 'relative',
              width: 268,
              height: 268,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#0a0a0a',
              border: '1px solid rgba(255,255,255,0.26)',
            }}
          >
            {/* 4px white corner anchor squares */}
            <div style={{ position: 'absolute', top: -4, left: -4, width: 8, height: 8, backgroundColor: '#ece9e1' }} />
            <div style={{ position: 'absolute', top: -4, right: -4, width: 8, height: 8, backgroundColor: '#ece9e1' }} />
            <div style={{ position: 'absolute', bottom: -4, left: -4, width: 8, height: 8, backgroundColor: '#ece9e1' }} />
            <div style={{ position: 'absolute', bottom: -4, right: -4, width: 8, height: 8, backgroundColor: '#ece9e1' }} />

            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 16 16"
              width="216"
              height="216"
              shapeRendering="crispEdges"
            >
              <rect width="16" height="16" fill="#0a0a0a" />
              <rect x="13" y="2" width="1" height="1" fill="#ff2b24" />
              <path
                fill="#ece9e1"
                d="M4 3h6v1H4z M4 4h2v9H4z M6 7h4v2H6z M6 12h4v1H6z M10 4h1v3h-1z M11 5h1v2h-1z M10 9h1v3h-1z M11 9h1v2h-1z"
              />
            </svg>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: fonts.length > 0 ? fonts : undefined,
    }
  );
}
