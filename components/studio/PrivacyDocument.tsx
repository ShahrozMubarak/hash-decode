'use client';

import { useState, useEffect } from 'react';
import { ShieldCheck, Lock, FileText, Trash2, CheckCircle2, ArrowUpRight } from 'lucide-react';
import styles from './PrivacyDocument.module.css';

type SectionItem = {
  id: string;
  title: string;
  icon: typeof ShieldCheck;
};

const sections: SectionItem[] = [
  { id: 'project-inquiries', title: 'Project inquiries', icon: FileText },
  { id: 'traffic-prevention', title: 'Traffic & abuse prevention', icon: ShieldCheck },
  { id: 'external-providers', title: 'Preferences & external providers', icon: Lock },
  { id: 'contact-deletion', title: 'Contact & data deletion', icon: Trash2 },
];

export default function PrivacyDocument() {
  const [activeId, setActiveId] = useState<string>('project-inquiries');

  useEffect(() => {
    const handleScroll = () => {
      // The shared sticky navigation and scroll transition can place a target
      // below the old 140px cutoff. Use a bounded reading-line within the viewport.
      const scrollPosition = Math.min(260, Math.max(140, window.innerHeight * 0.29));

      for (let i = sections.length - 1; i >= 0; i--) {
        const el = document.getElementById(sections[i].id);
        if (el && el.getBoundingClientRect().top <= scrollPosition) {
          setActiveId(sections[i].id);
          return;
        }
      }
      setActiveId(sections[0].id);
    };

    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        handleScroll();
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    handleScroll();

    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'off' ? 'auto' : 'smooth' });
      setActiveId(id);
      window.history.replaceState(null, '', `#${id}`);
    }
  };

  return (
    <div className={styles.layout}>
      {/* Sticky Table of Contents (Desktop sidebar) */}
      <aside className={styles.sidebar} aria-label="Table of contents">
        <div className={styles.toc}>
          <span className={styles.tocLabel}>On this page</span>
          <nav className={styles.tocNav}>
            {sections.map((sec) => {
              const isActive = activeId === sec.id;
              const Icon = sec.icon;
              return (
                <a
                  key={sec.id}
                  href={`#${sec.id}`}
                  onClick={(e) => scrollToSection(e, sec.id)}
                  className={styles.tocLink}
                  aria-current={isActive ? 'location' : undefined}
                >
                  <Icon size={15} className={styles.tocIcon} aria-hidden="true" />
                  <span>{sec.title}</span>
                </a>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Main Document Body (max-width 68ch) */}
      <div className={styles.body}>
        {/* Section 1 */}
        <section
          id="project-inquiries"
          className={styles.section}
        >
          <div className={styles.sectionHead}>
            <span className={styles.sectionNumber}>Section 01</span>
            <h2 className={styles.sectionTitle}>Project inquiries</h2>
          </div>
          <div className={styles.copy}>
            <p>
              We store the name, email, budget, and project details you submit so the studio owner can
              review and respond with a tailored proposal. When email notifications are configured, a copy
              is sent to the designated studio inbox via Resend.
            </p>
            <p>
              Chat messages, your chat contact details, and studio replies are stored securely in session
              storage and our database so the conversation can continue seamlessly while the panel is open.
              The visitor access token stays in session storage in your browser tab.
            </p>
            <p>Manta accepts plain-text questions only. If you opt in as an adult, eligible non-private questions can be sent to Google Gemini; free-tier prompts and responses may be reviewed or used to improve Google’s services. With that consent, screened question text and an anonymous safety outcome may be retained for up to seven days for the authenticated studio owner’s safety review. Private or blocked question text is discarded; review records do not contain your network identifier or chat history. Do not submit personal, sensitive or confidential material.</p>
            <div className={styles.tip}>
                  <CheckCircle2 size={18} className={styles.tipIcon} aria-hidden="true" />
              <p>
                <strong>Security note:</strong> For your protection, never submit account passwords,
                production API secrets, or confidential client keys through our public inquiry forms.
              </p>
            </div>
          </div>
        </section>

        {/* Section 2 */}
        <section
          id="traffic-prevention"
          className={styles.section}
        >
          <div className={styles.sectionHead}>
            <span className={styles.sectionNumber}>Section 02</span>
            <h2 className={styles.sectionTitle}>Traffic and abuse prevention</h2>
          </div>
          <div className={styles.copy}>
            <p>
              We aggregate page view counts by day, page section, and broad referral category. These are
              aggregate counts, not unique visitor profiles or behavioral trackers.
            </p>
            <p>
              Our counting system uses <strong>no advertising cookies</strong> and strictly respects Do Not
              Track (DNT) and Global Privacy Control (GPC) browser headers. Short-lived, cryptographic hashed
              network identifiers help protect against bot attacks and rate-limit excessive API requests.
            </p>
          </div>
        </section>

        {/* Section 3 */}
        <section
          id="external-providers"
          className={styles.section}
        >
          <div className={styles.sectionHead}>
            <span className={styles.sectionNumber}>Section 03</span>
            <h2 className={styles.sectionTitle}>Preferences and external providers</h2>
          </div>
          <div className={styles.copy}>
            <p>
              Your interface motion preferences (reduced-motion vs standard) are saved locally on your
              device. Owner sign-in uses a secure, time-limited HTTP session cookie with strict cryptographic
              integrity checks.
            </p>
            <p>
              If enabled, Cloudflare Turnstile processes a lightweight verification challenge to prevent
              automated spam. Using our free security checker transmits the public domain hostname directly to
              the Mozilla HTTP Observatory API. Calendar booking, WhatsApp messaging, and live client project
              links open directly in their respective third-party providers.
            </p>
          </div>
        </section>

        {/* Section 4 */}
        <section
          id="contact-deletion"
          className={styles.section}
        >
          <div className={styles.sectionHead}>
            <span className={styles.sectionNumber}>Section 04</span>
            <h2 className={styles.sectionTitle}>Contact and data deletion</h2>
          </div>
          <div className={styles.copy}>
            <p>
              You maintain full rights to inspect, update, or permanently delete any inquiry information you
              have submitted to Hash Decode.
            </p>
            <p>
              Use our contact form to request prompt deletion of your project correspondence. Please include
              your project reference or the original email address used during submission so we can locate
              and purge your records.
            </p>
            <div className={styles.request}>
              <a className={styles.requestLink} href="/contact">
                <span>Submit a data request</span><ArrowUpRight size={18} aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

