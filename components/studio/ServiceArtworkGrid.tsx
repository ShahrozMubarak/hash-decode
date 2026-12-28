import PortfolioLink from './PortfolioLink';
import ProjectGalleryMotion from './ProjectGalleryMotion';
import styles from './ServiceArtworkGrid.module.css';

type ServiceArt='web'|'app'|'game'|'software';
const offerings:readonly {name:string;art:ServiceArt;href:string;description:string}[]=[
 {name:'Website Development',art:'web',href:'/contact?type=Web%20Platform',description:'Responsive websites, storefronts and web platforms that are easy to use and maintain.'},
 {name:'App Development',art:'app',href:'/contact?type=Custom%20Software&brief=App%20development',description:'Mobile-first and cross-platform applications built around clear, everyday workflows.'},
 {name:'Game Development',art:'game',href:'/contact?type=Custom%20Software&brief=Game%20development',description:'Interactive prototypes, browser games and real-time 3D experiences.'},
 {name:'Custom Software',art:'software',href:'/contact?type=Custom%20Software',description:'Business systems, dashboards and internal tools tailored to the people who use them.'},
];

/** Illustrative imagery, not actual client work. Lightweight local WebP. */
function Art({kind}:{kind:ServiceArt}){
 return <picture className={styles.picture}><source media="(max-width:600px)" srcSet={`/projects/service-art-v2/mobile/${kind}.webp`}/><img className={styles.art} src={`/projects/service-art-v2/${kind}.webp`} width={756} height={504} alt="" aria-hidden="true" loading="lazy" decoding="async"/></picture>;
}

export default function ServiceArtworkGrid({ detailed = false }: { detailed?: boolean } = {}){
 return <>
 {!detailed&&<header className={styles.editorial}><span className={styles.serviceKicker}>OUR SERVICES</span><h2>Good software starts with a clear idea.</h2><p>From a first website to a complex business workflow, we focus on making digital products straightforward to use. Tell us what you need, and we’ll help shape a practical first release.</p></header>}
 <ProjectGalleryMotion className={`${styles.grid}${detailed ? ` ${styles.detailed}` : ''}`} label="Services">
  {offerings.map((service,index)=>{
   const link=<PortfolioLink href={service.href} key={service.art} prefetch={false} className={styles.card} motionCard>
    <div className={styles.plate}><Art kind={service.art}/></div>
    <div className={styles.label}>
     {!detailed&&<span className={styles.ordinal} aria-hidden="true">{String(index+1).padStart(2,"0")}</span>}
     <span className={styles.title}>{service.name}</span>
     <span className={styles.arrow} aria-hidden="true"><svg viewBox="0 0 32 32" width="27" height="27"><path d="M4 16h23m-8-8 8 8-8 8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
    </div>
    <p className={styles.description}>{service.description}</p>
   </PortfolioLink>;
   return detailed ? <article className={styles.detailCard} key={service.art} id={service.art}>{link}</article> : link;
  })}
 </ProjectGalleryMotion>
 {!detailed&&<div className={styles.engagements} aria-label="Ways to work with HashDecode">
   <PortfolioLink href="/contact?type=Custom%20Software" prefetch={false} className={styles.engagement}>
    <span className={styles.eyebrow}>01 / FROM ZERO</span>
    <strong>Have an idea?<br/>Let's build it.</strong>
    <span>From your first sketch to a working digital product.</span>
    <span className={styles.engagementLink}>Start a project ↗</span>
   </PortfolioLink>
   <PortfolioLink href="/contact?type=Web%20Platform" prefetch={false} className={styles.engagement}>
    <span className={styles.eyebrow}>02 / NEXT VERSION</span>
    <strong>Already live?<br/>Make it better.</strong>
    <span>Refine the design, speed and experience of your existing product.</span>
    <span className={styles.engagementLink}>Discuss an upgrade ↗</span>
   </PortfolioLink>
 </div>}
 </>;
}
