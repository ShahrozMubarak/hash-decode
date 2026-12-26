import { publicPosts } from '@/lib/public-posts';
import { meta } from '@/lib/meta';
import Link from 'next/link';
import { ArrowUpRight, BookOpen } from 'lucide-react';
import editorial from '@/components/studio/EditorialInterior.module.css';
import styles from './BlogPage.module.css';

export const revalidate = 300;
export const metadata = meta(
  'Engineering Notes | Hash Decode',
  'Project stories and practical notes on software development, web design, delivery and application security.',
  '/blog'
);

function calculateReadTime(text: string): string {
  const words = text ? text.trim().split(/\s+/).length : 0;
  const minutes = Math.max(1, Math.ceil(words / 200));
  return `${minutes} min read`;
}

function formatDate(isoOrTimestamp?: string | number): string {
  if (!isoOrTimestamp) return 'Recent release';
  try {
    const d = new Date(isoOrTimestamp);
    if (!Number.isFinite(d.getTime())) return 'Recent release';
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return 'Recent release';
  }
}

export default async function Blog() {
  const posts = await publicPosts();

  return (
    <div className={`${editorial.page} ${styles.journal}`}>
      <header className={editorial.intro}>
        <h1>Engineering <span className={styles.accent}>notes.</span></h1>
        <p>Project stories and practical notes on software development, delivery, performance and application security.</p>
      </header>

      <section aria-label="Published engineering notes" className={styles.notes}>
        {posts.length > 0 ? (
          <div className={styles.noteList}>
            {posts.map((p, i) => (
              <article className={styles.note} key={p.id}>
                <Link className={styles.noteLink} href={`/blog/${p.id}`}>
                  <span className={styles.number} aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <div className={styles.noteText}>
                    <span className={styles.category}>{p.label || 'Engineering'}</span>
                    <h2>{p.title}</h2>
                    <p>{'description' in p ? p.description : p.body.replace(/\s+/g, ' ').slice(0, 130) + '...'}</p>
                    <div className={styles.meta}><span>{formatDate(p.updated)}</span>{'author' in p && <span>By {p.author}</span>}<span>{calculateReadTime(p.body)}</span></div>
                  </div>
                  {p.image && <div className={styles.thumbnail}><img src={p.image} alt={p.title} loading="lazy" decoding="async" width={480} height={260} /></div>}
                  <ArrowUpRight className={styles.arrow} size={24} aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <div className={styles.empty}>
            <BookOpen size={34} aria-hidden="true" />
            <h2>No engineering notes published yet</h2>
            <p>We are documenting production systems, architecture teardowns, and security insights. Check back soon or submit a project brief to start a conversation.</p>
            <Link href="/contact" className={styles.simpleLink}>Start a project <ArrowUpRight size={18} aria-hidden="true" /></Link>
          </div>
        )}
      </section>

      <div className={editorial.cta}>
        <div><h2>Start a project.</h2><p>Tell us what you&apos;re building. We&apos;ll tell you how we can help.</p></div>
        <Link href="/contact" className={editorial.ctaLink}>Start a project <ArrowUpRight size={20} aria-hidden="true" /></Link>
      </div>
    </div>
  );
}
