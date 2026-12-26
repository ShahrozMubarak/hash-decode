import { notFound } from 'next/navigation';
import Link from 'next/link';
import { listProjects } from '@/lib/studio-data';
import { studioProjects } from '@/lib/studio-projects';
import { Artwork } from '@/components/studio/Work';
import { projectArtwork, projectMobileArtwork } from '@/components/studio/ProjectGallery';
import PortfolioLink from '@/components/studio/PortfolioLink';
import styles from '@/components/studio/ProjectCase.module.css';
import { meta } from '@/lib/meta';
import { projectArticleFor } from '@/lib/project-articles';
import { getPublicConceptControls } from '@/lib/concept-controls-data';
import { conceptControlFor, conceptIsVisible, conceptDemoLinked, nextVisibleProject } from '@/lib/concept-controls';
import { ArrowUpRight, ArrowLeft } from 'lucide-react';

export const revalidate = 300;
type Props = { params: Promise<{ slug: string }> };
type Story={summary:string;brief:string;build:string;result:string};
// Public descriptions of the approved portfolio, not numerical performance claims.
const stories:Readonly<Record<string,Story>>={
 'foolish-arc':{summary:'A brand-led online commerce experience built around clear product discovery and a distinctive visual identity.',brief:'Give the brand a digital storefront that feels consistent with its creative identity and works across screen sizes.',build:'A visual product catalogue, responsive storefront and checkout journey, with an emphasis on clear navigation.',result:'A public website where visitors can explore the collection and shop through a cohesive experience.'},
 'hashgym':{summary:'A gym management application that brings member records, membership dates and daily operations into one place.',brief:'Reduce the need for separate spreadsheets and manual membership tracking at the front desk.',build:'An interface for gym staff to manage members, fees, membership expiry and day-to-day records.',result:'A purpose-built gym management system with a web interface for staff workflows.'},
 'pioneer-salt':{summary:'A digital storefront for Himalayan pink salt products, built around easy browsing and product presentation.',brief:'Present the product range clearly and make it easier for customers to explore the collection online.',build:'A responsive storefront with curated product categories and a simple retail shopping journey.',result:'A public retail website that gives the brand a consistent digital home for its products.'},
 'hash-roofing':{summary:'A web platform for roofing services, focused on helping property owners understand their options and request the next step.',brief:'Communicate roof installation and repair services while making the enquiry and quotation process approachable.',build:'A responsive service website with roofing information, a cost-estimation experience and client-facing workflows.',result:'A public website that brings roofing services and enquiry tools together in one place.'},
 'cadillac-showroom':{summary:'An independent interactive car showroom concept built around a fan-made Cadillac MAC-26 model.',brief:'Create an engaging vehicle experience where the model, rather than a conventional page layout, is the focus.',build:'A real 3D model, cinematic entrance, component inspection, chapter navigation and keyboard-friendly controls.',result:'A working local studio prototype with explorable parts. The artwork is a still from the licensed source geometry, not an official Cadillac or Formula One product.'},
 'octo-hive':{summary:'A personal workspace for organizing projects, tasks, and manual handoffs, plus the original visual dashboard concept.',brief:'Make work and progress easy to understand without treating unfinished tasks as completed.',build:'A local task inbox, projects, checklists, deadlines, priorities, manual handoffs, and result links. The original dashboard demonstrates coordinated workstreams with fictional status data.',result:'Two interactive local demos. The personal workspace stores fictional sample tasks in this browser; neither demo connects to a private account or live AI system.'},
};
export async function generateMetadata({ params }: Props) {
 const { slug } = await params;
 const [all, controls] = await Promise.all([listProjects(), getPublicConceptControls()]);
 const project = all.find(x => x.slug === slug);
 const known = studioProjects.find(x=>x.slug===slug), story=stories[slug];
 return project && conceptIsVisible(controls, slug) ? meta(known?.title || project.title, conceptControlFor(controls, slug)?.summary || story?.summary || project.summary, '/portfolio/' + project.slug, known ? projectArtwork(slug,known.image) : undefined) : { title:'Project not found', robots:{index:false} };
}
export default async function Case({ params }: Props) {
 const {slug}=await params;
 const [all, controls] = await Promise.all([listProjects(), getPublicConceptControls()]);
 const project=all.find(x=>x.slug===slug);
 if(!project || !conceptIsVisible(controls, slug))notFound();
 const known=studioProjects.find(x=>x.slug===slug), title=known?.title || project.title, story=stories[slug];
 const image=projectArtwork(slug,known?.image ?? project.image);
 const mobileImage=projectMobileArtwork(slug);
 const concept=['orbit-console','relay-board'].includes(slug)?'/lab/'+slug:undefined;
 const interactiveDemo=slug==='cadillac-showroom'?'/showcases/cadillac/index.html':slug==='octo-hive'?'/demos/octo-hive-personal/index.html?demo=1':undefined;
 const linked = !interactiveDemo || conceptDemoLinked(controls, slug);
 const href=linked ? (interactiveDemo || known?.liveUrl || project.url || concept) : undefined;
 const external=!interactiveDemo && Boolean(known?.liveUrl || project.url);
 const visibleAll = all.filter(item=>conceptIsVisible(controls,item.slug));
 const nextKnown=known?nextVisibleProject(controls,slug,visibleAll.map(item=>item.slug)):undefined;
 const next=nextKnown?visibleAll.find(x=>x.slug===nextKnown.slug):!known&&visibleAll.length>1?visibleAll[(visibleAll.indexOf(project)+1)%visibleAll.length]:undefined;
 const nextTitle=nextKnown?.title || next?.title;
 const nextArt=next?projectArtwork(next.slug,nextKnown?.image ?? next.image):undefined;
 const nextMobileArt=next?projectMobileArtwork(next.slug):undefined;
 const article=projectArticleFor(slug);
 const sections=[['The brief',story?.brief ?? project.challenge],['The build',story?.build ?? project.solution],['The result',story?.result ?? project.result]];
 return <article className={styles.case}>
  <PortfolioLink href="/portfolio" className={styles.back}><ArrowLeft size={19} aria-hidden="true"/> Back to work</PortfolioLink>
  <header className={styles.head}>
   <div><p className={styles.category}>{known?.eyebrow || project.category || 'Platform'}</p><h1 className={styles.title}>{title}</h1></div>
   <div><p className={styles.summary}>{conceptControlFor(controls, slug)?.summary || story?.summary || project.summary}</p>{href&&<a className={styles.live} href={href} target={external?'_blank':undefined} rel={external?'noopener noreferrer':undefined}>{slug==='octo-hive'?'Open personal workspace':interactiveDemo?'Open interactive demo':external?'Visit website':'Open concept'} <ArrowUpRight size={20} aria-hidden="true"/></a>}{slug==='octo-hive'&&linked&&<a className={styles.secondaryDemo} href="/showcases/octo-hive/index.html">View original dashboard demo <ArrowUpRight size={18} aria-hidden="true"/></a>}</div>
  </header>
  <figure className={styles.heroMedia}>{image?<picture>{mobileImage&&<source media="(max-width:600px)" srcSet={mobileImage}/>}<img src={image} alt={`${title} project artwork`} width={1200} height={800} loading="eager" decoding="async" fetchPriority="high"/></picture>:<Artwork project={project}/>}</figure>
  {slug==='cadillac-showroom'&&<p className={styles.credit}>Model: <a href="https://sketchfab.com/3d-models/2026-cadillac-mac-26-95bcd37aa7c649779efc33b90b6c023e" target="_blank" rel="noopener noreferrer">2026 Cadillac MAC-26 by Dave Love SketchFab (@Tyler_Dave)</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>. Geometry and presentation adapted; independent, unofficial concept.</p>}
  <div className={styles.bottom}>
   <section className={styles.story} aria-labelledby="project-story">
    <h2 id="project-story" className={styles.storyTitle}>Behind the work.</h2>
    {article&&<Link href={'/blog/'+article.id} className={styles.live}>Read about the project <ArrowUpRight size={20} aria-hidden="true"/></Link>}
    <div className={styles.details}>{sections.filter(([,value])=>Boolean(value)).map(([heading,value])=><section key={heading} className={styles.detail}><h3>{heading}</h3><p>{value}</p></section>)}</div>
   </section>
   {next&&<PortfolioLink href={'/portfolio/'+next.slug} className={styles.next}><div className={styles.nextCopy}><p>Next project</p><h2>{nextTitle}</h2><span className={styles.nextAction}>Explore project <ArrowUpRight size={21} aria-hidden="true"/></span></div>{nextArt&&<div className={styles.nextMedia}><picture>{nextMobileArt&&<source media="(max-width:600px)" srcSet={nextMobileArt}/>}<img src={nextArt} alt="" width={600} height={400} loading="lazy" decoding="async"/></picture></div>}</PortfolioLink>}
   <section className={styles.contact} aria-labelledby="case-contact"><div><h2 id="case-contact">Let&apos;s build your idea.</h2><p>Tell us what you&apos;re working on.</p></div><Link href="/contact" className={styles.contactLink}>Start a project <ArrowUpRight aria-hidden="true" size={22}/></Link></section>
  </div>
 </article>;
}
