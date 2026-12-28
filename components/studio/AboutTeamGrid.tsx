import { defaultFounders, type Founder } from '@/lib/studio-defaults';
import { prioritizePublicFounderOrder, resolvePublicFounderPortrait } from '@/lib/public-team';
import { founderName, founderLinkedIn, founderInstagram } from '@/lib/public-founder';
import { ArrowUpRight, Plus } from 'lucide-react';
import styles from './AboutTeamGrid.module.css';

export default function AboutTeamGrid({ founders }: { founders?: Founder[] }) {
  const list = prioritizePublicFounderOrder(founders?.length ? founders : defaultFounders).map(founder => founder.id === 'shahroz-dogar' ? { ...founder, name: founderName, url: founderLinkedIn } : founder);
  return (
    <div className={styles.grid} aria-label="Studio leadership">
      {list.map(founder => (
        <article className={styles.member} key={founder.id || founder.name} id={founder.id === 'shahroz-dogar' ? 'shahroz-mubarak' : undefined}>
          <div className={styles.portrait}>
            <img src={resolvePublicFounderPortrait(founder.image)} alt={founder.name} width={560} height={700} loading="lazy" decoding="async" />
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
