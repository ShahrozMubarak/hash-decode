import { meta } from '@/lib/meta';
import PrivacyDocument from '@/components/studio/PrivacyDocument';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import styles from './PrivacyPage.module.css';

export const revalidate = 3600;

export const metadata = meta(
  'Privacy Notice | Hash Decode',
  'How Hash Decode handles project inquiries, aggregate traffic counts, security scans, and third-party integrations.',
  '/privacy'
);

export default function Privacy() {
  return (
    <article className={styles.page}>
      {/* Centered Hero */}
      <header className={styles.intro}>
        <p className={styles.label}>Studio policy</p>
        <h1 className={styles.title}>
          Privacy notice.
        </h1>
        <p className={styles.lead}>
          Honest data practices. No advertising cookies, no behavioural profiling, and complete client ownership over your project information.
        </p>
      </header>

      {/* Main Document with Sticky Desktop TOC */}
      <div className={styles.document}>
        <PrivacyDocument />
      </div>

      {/* Single Wide Ink CTA Card */}
      <div className={styles.contact}>
        <div><h2>Start a project.</h2><p>Tell us what you&apos;re building. We&apos;ll tell you how we can help.</p></div>
        <Link href="/contact" className={styles.link}>Start a project <ArrowUpRight size={20} aria-hidden="true" /></Link>
      </div>
    </article>
  );
}
