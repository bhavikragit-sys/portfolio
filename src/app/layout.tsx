import type { Metadata, Viewport } from 'next';
import {
  Space_Grotesk,
  JetBrains_Mono,
  Instrument_Sans,
} from 'next/font/google';
import { SITE, getSiteUrl } from '@/data/site';
import { PortfolioUiProvider } from '@/components/interactive/ResumeContext';
import { PetPreloader } from '@/components/layout/PetPreloader';
import { ClientOverlays } from '@/components/layout/ClientOverlays';
import { JsonLd } from '@/components/seo/JsonLd';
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
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(location.pathname==='/'&&sessionStorage.getItem('portfolio_pet_booted')==='1'){document.documentElement.dataset.booted='1';}}catch(e){}",
          }}
        />
      </head>
      <body>
        <JsonLd />
        <PortfolioUiProvider>
          <PetPreloader />
          {children}
          <ClientOverlays />
        </PortfolioUiProvider>
      </body>
    </html>
  );
}
