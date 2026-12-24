import type { Metadata, Viewport } from 'next';
import {
  Space_Grotesk,
  JetBrains_Mono,
  Instrument_Sans,
} from 'next/font/google';
import { SITE, getSiteUrl } from '@/data/site';
import { PortfolioUiProvider } from '@/components/interactive/ResumeContext';
import { Loader } from '@/components/layout/Loader';
import { SmoothScroll } from '@/components/layout/SmoothScroll';
import { ProjectModal } from '@/components/interactive/ProjectModal';
import { CommandPalette } from '@/components/interactive/CommandPalette';
import { JsonLd } from '@/components/seo/JsonLd';
import { GridCursor } from '@/components/interactive/GridCursor';
import '@/styles/globals.scss';

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-mono',
  display: 'swap',
});

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-bio',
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
      className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} ${instrumentSans.variable}`}
    >
      <body>
        <a href="#home" className="skip-link">
          Skip to main content
        </a>
        <JsonLd />
        <PortfolioUiProvider>
          <GridCursor />
          <Loader />
          <SmoothScroll />
          {children}
          <ProjectModal />
          <CommandPalette />
        </PortfolioUiProvider>
      </body>
    </html>
  );
}
