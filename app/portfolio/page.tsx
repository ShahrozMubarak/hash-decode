import { meta } from '@/lib/meta';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import ProjectGallery from '@/components/studio/ProjectGallery';
import styles from '@/components/studio/EditorialInterior.module.css';
import { getPublicConceptControls } from '@/lib/concept-controls-data';
import { controlledStudioProjects } from '@/lib/concept-controls';

export const revalidate = 300;
export const metadata = meta('Work & Projects | Hash Decode','Explore our websites, custom software and independent interactive studio concepts.','/portfolio');

export default async function Portfolio(){
 const projects = controlledStudioProjects(await getPublicConceptControls());
 return <div className={styles.page}>
  <header className={styles.intro}><h1>Selected work.</h1><p>Websites, software and studio concepts. Explore the thinking and the build behind each project.</p></header>
  <section aria-label="Selected projects and studio concepts"><ProjectGallery projects={projects} priorityFirst/></section>
  <section className={styles.cta} aria-labelledby="work-contact"><div><h2 id="work-contact">Your project could be next.</h2><p>Share your idea with our studio.</p></div><Link href="/contact" className={styles.ctaLink}>Start a project <ArrowUpRight aria-hidden="true" size={22}/></Link></section>
 </div>;
}
