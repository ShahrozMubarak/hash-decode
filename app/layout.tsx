import { Inter, JetBrains_Mono } from 'next/font/google';
import PageExperience from '@/components/studio/PageExperience';
import Visit from '@/components/studio/Visit';
import RevealObserver from '@/components/studio/RevealObserver';
import CardTiltManager from '@/components/studio/CardTiltManager';
import ToastManager from '@/components/studio/ToastManager';
import NavigationProgressBar from '@/components/studio/NavigationProgressBar';
import PageTransition from '@/components/studio/PageTransition';
import ScrollDots from '@/components/studio/ScrollDots';
import type { Metadata, Viewport } from 'next';
import './globals.css';
import './motion-ui.css';
import './motion.css';
import './refinements.css';
import './liquid.css';
import { Header, Footer } from '@/components/studio/Shell';
import { origin } from '@/lib/meta';
import { founderName, founderLinkedIn, founderInstagram } from '@/lib/public-founder';
import { PUBLIC_CONTACT_PHONES } from '@/lib/public-contact';

const inter = Inter({ subsets: ['latin'], variable: '--font-body', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap' });

export const viewport: Viewport = {
  themeColor: '#ffffff',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: origin ? new URL(origin) : undefined,
  title: 'Hash Decode | Software Design & Engineering',
  description: 'Independent software studio founded by Shahroz Mubarak, building websites, apps, games and custom software with authorized security reviews.',
  authors: [{ name: founderName, url: founderLinkedIn }],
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
  '@id': (origin || 'https://hashdecode.com') + '/#organization',
  name: 'Hash Decode',
  founder: [
    { '@type': 'Person', '@id': (origin || 'https://hashdecode.com') + '/about#shahroz-mubarak', name: founderName, jobTitle: 'Co-Founder & Lead Systems Architect', sameAs: [founderLinkedIn, founderInstagram] },
    { '@type': 'Person', name: 'Junaid Tariq', jobTitle: 'Co-Founder & Full-Stack Systems Engineer' },
    { '@type': 'Person', name: 'Fawad Feroz', jobTitle: 'Founder and Sales Head' },
  ],
  member: [{ '@type': 'Person', name: 'Shahmeer Khan', jobTitle: 'Lead Product & Interaction Designer' }],
  url: origin || 'https://hashdecode.com',
  logo: (origin || 'https://hashdecode.com') + '/logo.png',
  description: 'Independent software studio founded by Shahroz Mubarak, building websites, apps, games and custom software with authorized security reviews.',
  email: 'hashdecodeofficial@gmail.com',
  telephone: PUBLIC_CONTACT_PHONES.map(phone => phone.e164),
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Johar Town',
    addressLocality: 'Lahore',
    addressRegion: 'Punjab',
    addressCountry: 'PK',
  },
  contactPoint: PUBLIC_CONTACT_PHONES.map(phone => ({
    "@type": "ContactPoint",
    telephone: phone.e164,
    name: phone.name,
    contactType: phone.role + " contact",
    availableLanguage: ["English", "Urdu"],
  })),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable}`}>
      <body id="top" className={`${inter.variable} ${mono.variable}`}>
        {origin && (<script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd).replace(/</g, '\\u003c') }}
        />)}
        <a href="#main" className="skip-link">Skip to main content</a>
        <NavigationProgressBar />
        <RevealObserver />
        <CardTiltManager />
        <ToastManager />
        <ScrollDots />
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
