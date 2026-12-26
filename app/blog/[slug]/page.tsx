import { publicPosts } from '@/lib/public-posts';
import { founderName, founderLinkedIn, founderInstagram, publisherName } from '@/lib/public-founder';
import { meta, origin } from '@/lib/meta';
import { notFound } from 'next/navigation';
import ReadingProgressBar from '@/components/studio/ReadingProgressBar';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import editorial from '@/components/studio/EditorialInterior.module.css';
import styles from '../BlogPage.module.css';

export const revalidate = 300;

type Props = {
  params: Promise<{ slug: string }>;
};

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

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const posts = await publicPosts();
  const p = posts.find((x) => x.id === slug);
  if (!p) {
    return { title: 'Note not found | Hash Decode', robots: { index: false } };
  }
  if ('author' in p) {
    const base = meta(p.title, p.description, `/blog/${p.id}`);
    const title = `${p.title} | Hash Decode`;
    const image = origin && !p.image.endsWith('.svg') ? new URL(p.image, origin).href : undefined;
    return {
      ...base,
      title,
      authors: [{ name: founderName, url: founderLinkedIn }],
      openGraph: {
        ...base.openGraph,
        title,
        type: 'article' as const,
        authors: [founderName],
        publishedTime: p.publicationDate,
        modifiedTime: p.publicationDate,
        ...(image ? { images: [{ url: image, alt: p.title }] } : {}),
      },
      twitter: { ...base.twitter, title, ...(image ? { images: [image] } : {}) },
    };
  }
  return meta(`${p.title} | Hash Decode Engineering Notes`, p.body.replace(/\s+/g, ' ').slice(0, 156), `/blog/${p.id}`);
}

export default async function Post({ params }: Props) {
  const { slug } = await params;
  const allPosts = await publicPosts();
  const p = allPosts.find((x) => x.id === slug);

  if (!p) notFound();

  const readTime = calculateReadTime(p.body);
  const dateStr = formatDate(p.updated);

  // Find related posts (same tag first, then others, max 2)
  const otherPosts = allPosts.filter((x) => x.id !== p.id);
  const sameTagPosts = otherPosts.filter((x) => x.label && x.label === p.label);
  const fallbackPosts = otherPosts.filter((x) => !sameTagPosts.includes(x));
  const relatedPosts = [...sameTagPosts, ...fallbackPosts].slice(0, 2);

  const updated = p.updated ? new Date(p.updated) : null;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: p.title,
    author: 'author' in p ? {
      '@type': 'Person', name: p.author, sameAs: [founderLinkedIn, founderInstagram],
      ...(origin ? { '@id': `${origin}/about#shahroz-mubarak`, url: `${origin}/about` } : {}),
      worksFor: { '@type': 'Organization', name: publisherName },
    } : { '@type': 'Organization', name: publisherName },
    publisher: { '@type': 'Organization', name: publisherName, ...(origin ? { '@id': `${origin}/#organization`, url: origin } : {}) },
    ...(origin ? { mainEntityOfPage: `${origin}/blog/${p.id}`, ...(p.image ? { image: new URL(p.image, origin).href } : {}) } : {}),
    ...('description' in p ? { description: p.description, datePublished: p.publicationDate } : {}),
    ...(updated && Number.isFinite(updated.getTime()) ? { dateModified: updated.toISOString() } : {}),
  };

  // Parse body text into structured blocks
  const rawBlocks = p.body.split(/\n\s*\n/).filter(Boolean);

  return (
    <article className={`${editorial.page} ${styles.journal}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
      <ReadingProgressBar />
      <div className={styles.articleHeader}>
        <Link className={styles.simpleLink} href="/blog"><ArrowLeft size={18} aria-hidden="true" /> All engineering notes</Link>
        <header className={styles.articleIntro}>
          <div className={styles.meta}>
            <span className={styles.category}>{p.label || 'Engineering'}</span><span>{dateStr}</span>{'author' in p && <span>By {p.author}</span>}<span>{readTime}</span>
          </div>
          <h1>{p.title}</h1>
        </header>
      </div>

      {p.image && <div className={styles.featured}><img width={1200} height={640} loading="lazy" decoding="async" alt={p.title} src={p.image} /></div>}

      <div className={styles.prose}>
        {rawBlocks.map((block, idx) => {
          const trimmed = block.trim();
          // Preserve the original article blocks and interpretation.
          if (trimmed.startsWith('```') && trimmed.endsWith('```')) {
            const lines = trimmed.split('\n');
            const codeContent = lines.slice(1, -1).join('\n');
            return <pre key={idx} className={styles.code}><code>{codeContent}</code></pre>;
          }
          if (trimmed.length < 80 && !trimmed.includes('.') && !trimmed.startsWith('-')) {
            return <h2 key={idx}>{trimmed}</h2>;
          }
          return <p key={idx}>{trimmed}</p>;
        })}
        {'projectSlug' in p && <p className={styles.source}><Link href={`/portfolio/${p.projectSlug}`} className={styles.simpleLink}>Explore this project <ArrowUpRight size={16} aria-hidden="true" /></Link></p>}
        {p.url && (
          <p className={styles.source}>
            <a href={p.url} target="_blank" rel="noopener noreferrer" className={styles.simpleLink}>External source / reference <ArrowUpRight size={16} aria-hidden="true" /></a>
          </p>
        )}
      </div>

      {relatedPosts.length > 0 && (
        <section className={styles.related} aria-labelledby="related-notes-heading">
          <h2 id="related-notes-heading">Related notes.</h2>
          <div className={styles.noteList}>
            {relatedPosts.map((rp, i) => (
              <article className={styles.note} key={rp.id}>
                <Link className={styles.noteLink} href={`/blog/${rp.id}`}>
                  <span className={styles.number} aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <div className={styles.noteText}><span className={styles.category}>{rp.label || 'Engineering'}</span><h3>{rp.title}</h3><p>{rp.body.replace(/\s+/g, ' ').slice(0, 110)}...</p><div className={styles.meta}><span>{formatDate(rp.updated)}</span><span>{calculateReadTime(rp.body)}</span></div></div>
                  <ArrowUpRight className={styles.arrow} size={24} aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        </section>
      )}

      <div className={editorial.cta}>
        <div><h2>Start a project.</h2><p>Tell us what you&apos;re building. We&apos;ll tell you how we can help.</p></div>
        <Link href="/contact" className={editorial.ctaLink}>Start a project <ArrowUpRight size={20} aria-hidden="true" /></Link>
      </div>
    </article>
  );
}
