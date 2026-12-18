import PageExperience from '@/components/studio/PageExperience';
import Visit from '@/components/studio/Visit';
import RevealObserver from '@/components/studio/RevealObserver';
import ToastManager from '@/components/studio/ToastManager';
import NavigationProgressBar from '@/components/studio/NavigationProgressBar';
import PageTransition from '@/components/studio/PageTransition';
import type { Metadata, Viewport } from 'next';
import './globals.css';
import './motion-ui.css';
import './motion.css';
import './refinements.css';
import './liquid.css';
import { Header, Footer } from '@/components/studio/Shell';
import { origin } from '@/lib/meta';

import './studio.css';
import './interaction.css';
import { description } from '@/lib/offering';

export const viewport: Viewport = {
  themeColor: '#ffffff',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: origin ? new URL(origin) : undefined,
  title: 'Hash Decode | Software Design & Engineering',
  description,
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/logo.png', sizes: 'any', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  manifest: '/manifest.webmanifest',
};

const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Hash Decode',
  url: origin || 'https://hashdecode.com',
  logo: (origin || 'https://hashdecode.com') + '/logo.png',
  description,
  email: 'hashdecodeofficial@gmail.com',
  telephone: '+923001237124',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Johar Town',
    addressLocality: 'Lahore',
    addressRegion: 'Punjab',
    addressCountry: 'PK',
  },
  contactPoint: [
    {
      '@type': 'ContactPoint',
      telephone: '+92-300-1237124',
      contactType: 'customer support',
      availableLanguage: ['English', 'Urdu'],
    },
    {
      '@type': 'ContactPoint',
      telephone: '+92-321-4866916',
      contactType: 'technical inquiries',
      availableLanguage: ['English', 'Urdu'],
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body id="top">
        <script dangerouslySetInnerHTML={{__html:"try{if(localStorage.getItem('hd-theme')==='dark')document.documentElement.dataset.theme='dark'}catch{}"}}/>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <a href="#main" className="skip-link">Skip to main content</a>
        <NavigationProgressBar />
        <RevealObserver />
        <ToastManager />
        <Header />
        <main id="main" tabIndex={-1}>
          <PageExperience />
          <PageTransition>
            {children}
          </PageTransition>
        </main>
        <Footer />
        <Visit />
      </body>
    </html>
  );
}
