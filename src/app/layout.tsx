import type { Metadata, Viewport } from 'next';
import {
  Instrument_Sans,
  Instrument_Serif,
  Space_Mono,
} from 'next/font/google';
import { SITE, getSiteUrl } from '@/data/site';
import { PortfolioUiProvider } from '@/components/interactive/ResumeContext';
import { CompanionProvider } from '@/components/interactive/CompanionContext';
import { Loader } from '@/components/layout/Loader';
import { SmoothScroll } from '@/components/layout/SmoothScroll';
import { ProjectModal } from '@/components/interactive/ProjectModal';
import { CommandPalette } from '@/components/interactive/CommandPalette';
import { JsonLd } from '@/components/seo/JsonLd';
import { ScrollSceneMount } from '@/components/interactive/ScrollSceneMount';
import { GridCursor } from '@/components/interactive/GridCursor';
import '@/styles/globals.scss';

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-instrument-sans',
  display: 'swap',
});

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-instrument-serif',
  display: 'swap',
});

const spaceMono = Space_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-space-mono',
  display: 'swap',
});

const siteUrl = getSiteUrl();

export const viewport: Viewport = {
  themeColor: '#080808',
  colorScheme: 'dark',
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: SITE.pageTitle,
  description: SITE.pageDescription,
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    url: '/',
    title: SITE.pageTitle,
    description: SITE.pageDescription,
    siteName: SITE.fullName,
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE.pageTitle,
    description: SITE.pageDescription,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${instrumentSans.variable} ${instrumentSerif.variable} ${spaceMono.variable}`}
    >
      <body>
        <a href="#home" className="skip-link">
          Skip to main content
        </a>
        <JsonLd />
        <PortfolioUiProvider>
          <CompanionProvider>
            <ScrollSceneMount />
            <GridCursor />
            <Loader />
            <SmoothScroll />
            {children}
            <ProjectModal />
            <CommandPalette />
          </CompanionProvider>
        </PortfolioUiProvider>
      </body>
    </html>
  );
}
