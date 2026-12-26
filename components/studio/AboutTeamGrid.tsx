import { defaultFounders, type Founder } from '@/lib/studio-defaults';
import { prioritizePublicFounderOrder } from '@/lib/public-team';
import { founderName, founderLinkedIn, founderInstagram } from '@/lib/public-founder';
import { ArrowUpRight, Plus } from 'lucide-react';
import styles from './AboutTeamGrid.module.css';

// Use the approved website portraits for the four original team photos. A
// distinct CMS-provided image remains authoritative for any later profile edit.
const portraits: Readonly<Record<string, string>> = {
  '/team/shahroz.jpeg': '/team/homepage-portraits-v3/shahroz.jpg',
  '/team/junaid.jpeg': '/team/homepage-portraits-v3/junaid.jpg',
  '/team/shahmeer.jpeg': '/team/homepage-portraits-v3/shahmeer.jpg',
  '/team/fawad.jpeg': '/team/homepage-portraits-v3/fawad.jpg',
};

export default function AboutTeamGrid({ founders }: { founders?: Founder[] }) {
  const list = prioritizePublicFounderOrder(founders?.length ? founders : defaultFounders).map(founder => founder.id === 'shahroz-dogar' ? { ...founder, name: founderName, url: founderLinkedIn } : founder);
  return (
    <div className={styles.grid} aria-label="Studio leadership">
      {list.map(founder => (
        <article className={styles.member} key={founder.id || founder.name} id={founder.id === 'shahroz-dogar' ? 'shahroz-mubarak' : undefined}>
          <div className={styles.portrait}>
            <img src={portraits[founder.image] || founder.image} alt={founder.name} width={560} height={700} loading="lazy" decoding="async" />
          </div>
          <div className={styles.info}>
            <h3>{founder.name}</h3>
            <p className={styles.role}>{founder.role}</p>
            <details className={styles.details}>
              <summary>Profile <Plus size={17} aria-hidden="true" /></summary>
              <p>{founder.bio}</p>
              {founder.quote && <blockquote>“{founder.quote}”</blockquote>}
            </details>
            {founder.url && <a href={founder.url} target="_blank" rel="noopener noreferrer" className={styles.link}>{founder.id === 'shahroz-dogar' ? 'LinkedIn' : 'Connect'} <ArrowUpRight size={15} aria-hidden="true" /></a>}
            {founder.id === 'shahroz-dogar' && <a href={founderInstagram} target="_blank" rel="noopener noreferrer" className={styles.link}>Instagram <ArrowUpRight size={15} aria-hidden="true" /></a>}
          </div>
        </article>
      ))}
    </div>
  );
}
