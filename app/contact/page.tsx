import ContactForm from '@/components/studio/ContactForm';
import { meta } from '@/lib/meta';
import { ArrowUpRight, Mail, Phone, MapPin } from 'lucide-react';
import { description } from '@/lib/offering';
export const metadata = meta('Contact Hash Decode', description, '/contact');

type Query = Promise<{ type?: string | string[]; brief?: string | string[] }>;

export default async function Contact({ searchParams }: { searchParams: Query }) {
  const q = await searchParams;

  return (
    <div className="wrap interior page-contact-content">
      {/* Centered Page Intro */}
      <header className="page-intro" style={{ textAlign: 'center', maxWidth: '760px', margin: '0 auto var(--s-6)' }} data-reveal="fade">
        <p className="section-rule-label">Contact</p>
        <h1 className="inner-hero-h1">
          Let’s talk.
        </h1>
        <p className="section-rule-lead" style={{ margin: '16px auto 0' }}>
          Tell us what you want to make, who it’s for and when you need it.
        </p>
      </header>

      {/* Project brief */}
      <div
        className="contact-form-card is-visible"
        style={{ width: '100%', maxWidth: '1120px', margin: '0 auto' }}
        data-reveal="up"
      >
        <div style={{ position: 'relative', zIndex: 2 }}>
          <ContactForm
            initial={typeof q.type === 'string' ? q.type : ''}
            initialBrief={typeof q.brief === 'string' ? q.brief : ''}
          />
        </div>
      </div>

      {/* Contact details */}
      <div className="contact-secondary-channels-section" style={{ width: '100%', maxWidth: '1120px', margin: '48px auto 0' }} data-reveal="up">
        {/* Contact Channel Cards Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '20px',
            marginBottom: '32px',
          }}
        >
          <a
            className="contact-channel-pill hd-card"
            href="https://wa.me/923001237124"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp 0300 1237124"
            style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '20px', borderRadius: '18px', background: 'rgba(11, 31, 58, 0.03)', border: '1px solid rgba(11, 31, 58, 0.08)' }}
          >
            <div className="channel-icon-wrap" aria-hidden="true">
              <Phone size={18} />
            </div>
            <div className="channel-text" style={{ flex: 1 }}>
              <strong style={{ display: 'block', fontSize: '14px', color: '#161616' }}>WhatsApp Hotline</strong>
              <span style={{ fontSize: '13px', color: 'rgba(0,0,0,0.6)' }}>0300 1237124 / 0321 4866916</span>
            </div>
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>

          <a
            className="contact-channel-pill hd-card"
            href="mailto:hashdecodeofficial@gmail.com"
            style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '20px', borderRadius: '18px', background: 'rgba(11, 31, 58, 0.03)', border: '1px solid rgba(11, 31, 58, 0.08)' }}
          >
            <div className="channel-icon-wrap" aria-hidden="true">
              <Mail size={18} />
            </div>
            <div className="channel-text" style={{ flex: 1 }}>
              <strong style={{ display: 'block', fontSize: '14px', color: '#161616' }}>Official Studio Email</strong>
              <span style={{ fontSize: '13px', color: 'rgba(0,0,0,0.6)' }}>hashdecodeofficial@gmail.com</span>
            </div>
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>

          <div
            className="contact-channel-pill hd-card location-channel-pill"
            style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '20px', borderRadius: '18px', background: 'rgba(11, 31, 58, 0.03)', border: '1px solid rgba(11, 31, 58, 0.08)' }}
          >
            <div className="channel-icon-wrap" aria-hidden="true">
              <MapPin size={18} />
            </div>
            <div className="channel-text" style={{ flex: 1 }}>
              <strong style={{ display: 'block', fontSize: '14px', color: '#161616' }}>Studio Headquarters</strong>
              <span style={{ fontSize: '13px', color: 'rgba(0,0,0,0.6)' }}>Johar Town, Lahore, Pakistan</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
