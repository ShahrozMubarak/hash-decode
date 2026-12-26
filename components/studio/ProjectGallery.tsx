import { ArrowUpRight } from 'lucide-react';
import { studioProjects, type StudioProject } from '@/lib/studio-projects';
import PortfolioLink from './PortfolioLink';
import ProjectGalleryMotion from './ProjectGalleryMotion';
import styles from './ProjectGallery.module.css';

/** The four original portfolio items keep their canonical catalog and links. */
export function projectArtwork(slug: string, fallback?: string) {
  const four = ['foolish-arc', 'hashgym', 'pioneer-salt', 'hash-roofing'];
  return four.includes(slug) ? `/projects/portfolio-lusion-v2/${slug}.webp` : fallback;
}

export function projectMobileArtwork(slug: string) {
  return ['foolish-arc', 'hashgym', 'pioneer-salt', 'hash-roofing'].includes(slug) ? `/projects/portfolio-lusion-v2/mobile/${slug}.webp` : slug==='cadillac-showroom' ? '/projects/studio-concepts/mobile/cadillac-showroom.webp' : undefined;
}

function ProjectCard({ project, priority = false }: { project: StudioProject; priority?: boolean }) {
  const image = projectArtwork(project.slug, project.image);
  const mobileImage = projectMobileArtwork(project.slug);
  return (
    <article className={styles.card} data-project-card>
      <PortfolioLink href={'/portfolio/' + project.slug} prefetch={false} className={styles.cardLink}>
        <div className={styles.media}>
          {image && <picture className={styles.picture}>{mobileImage&&<source media="(max-width:600px)" srcSet={mobileImage}/>}<img className={styles.image} src={image} alt="" width={1200} height={800} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} decoding="async" /></picture>}
        </div>
        <div className={styles.caption}>
          <div className={styles.nameRow}>
            <span className={styles.arrow} aria-hidden="true"><ArrowUpRight size={25} strokeWidth={2} /></span>
            <h3 className={styles.name}>{project.title}</h3>
          </div>
          <p className={styles.category}>{project.eyebrow}</p>
        </div>
      </PortfolioLink>
    </article>
  );
}

export default function ProjectGallery({ projects = studioProjects.filter(p => !p.isUtility), priorityFirst = false }: { projects?: readonly StudioProject[]; priorityFirst?: boolean }) {
  return <ProjectGalleryMotion className={styles.grid}>{projects.map((project, index) => <ProjectCard key={project.slug} project={project} priority={priorityFirst && index === 0} />)}</ProjectGalleryMotion>;
}
