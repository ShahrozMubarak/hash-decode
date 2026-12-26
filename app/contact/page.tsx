import ContactForm from '@/components/studio/ContactForm';
import FAQAccordion from '@/components/studio/FAQAccordion';
import { meta } from '@/lib/meta';
import { PUBLIC_CONTACT_PHONES, PUBLIC_WHATSAPP_PHONE, telHref, whatsappHref } from '@/lib/public-contact';
import { ArrowUpRight, Mail, Phone, MessageCircle, MapPin } from 'lucide-react';
import styles from './ContactPage.module.css';

export const metadata = meta(
  'Start a Software Project | Hash Decode',
  'Send a brief for a web platform, internal tool, custom application or security audit. Tell Hash Decode about your goals, budget and timing.',
  '/contact'
);

type Query = Promise<{ type?: string | string[]; brief?: string | string[] }>;

export default async function Contact({ searchParams }: { searchParams: Query }) {
  const q = await searchParams;
  const scope = typeof q.type === 'string' ? q.type : '';
  const brief = typeof q.brief === 'string' ? q.brief : '';

  return (
    <div className={styles.page}>
      <div className={styles.layout}>
        <header className={styles.intro}>
          <h1>Start a <span>project.</span></h1>
          <p>Tell us what you want to build. We’ll work with you on a clear scope and proposal.</p>
        </header>
        <section className={styles.formPane} aria-label="Project inquiry">
          <ContactForm key={JSON.stringify([scope, brief])} initial={scope} initialBrief={brief} presentation="contact" />
        </section>
        <aside className={styles.direct} aria-label="Contact Hash Decode">
          <h2>Talk to us.</h2>
          <div className={styles.channels}>
            <a href="mailto:hashdecodeofficial@gmail.com" className={styles.channel}>
              <Mail aria-hidden="true" size={21} /><span><strong>Email</strong><span>hashdecodeofficial@gmail.com</span></span><ArrowUpRight aria-hidden="true" size={20} />
            </a>
            {PUBLIC_CONTACT_PHONES.map(phone => (
              <a key={phone.e164} href={telHref(phone.e164)} className={styles.channel}>
                <Phone aria-hidden="true" size={21} /><span><strong>{phone.name} — {phone.role}</strong><span>{phone.display}</span></span><ArrowUpRight aria-hidden="true" size={20} />
              </a>
            ))}
            <a href={whatsappHref(PUBLIC_WHATSAPP_PHONE.e164)} target="_blank" rel="noopener noreferrer" className={styles.channel}>
              <MessageCircle aria-hidden="true" size={21} /><span><strong>WhatsApp — {PUBLIC_WHATSAPP_PHONE.name}</strong><span>{PUBLIC_WHATSAPP_PHONE.display}</span></span><ArrowUpRight aria-hidden="true" size={20} />
            </a>
            <div className={styles.channel}>
              <MapPin aria-hidden="true" size={21} /><span><strong>Lahore, Pakistan</strong><span>Johar Town</span></span>
            </div>
          </div>
        </aside>
      </div>
      <section className={styles.faq} aria-labelledby="contact-faq-heading">
        <h2 id="contact-faq-heading">Questions<span>?</span></h2>
        <FAQAccordion />
      </section>
    </div>
  );
}
