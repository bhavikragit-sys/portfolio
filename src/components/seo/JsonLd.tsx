import { buildPortfolioJsonLd } from '@/lib/seo/jsonld';

export function JsonLd() {
  const data = buildPortfolioJsonLd();
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, '\\u003c'),
      }}
    />
  );
}
