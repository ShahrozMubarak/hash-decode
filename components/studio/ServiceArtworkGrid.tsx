import PortfolioLink from './PortfolioLink';
import ProjectGalleryMotion from './ProjectGalleryMotion';
import styles from './ServiceArtworkGrid.module.css';

type ServiceArt='web'|'app'|'game'|'software'|'cloud'|'security';
const offerings:readonly {name:string;art:ServiceArt;href:string;description:string}[]=[
 {name:'Website Development',art:'web',href:'/contact?type=Web%20Platform',description:'Responsive websites, storefronts and web platforms that are easy to use and maintain.'},
 {name:'App Development',art:'app',href:'/contact?type=Custom%20Software&brief=App%20development',description:'Mobile-first and cross-platform applications built around clear, everyday workflows.'},
 {name:'Game Development',art:'game',href:'/contact?type=Custom%20Software&brief=Game%20development',description:'Interactive prototypes, browser games and real-time 3D experiences.'},
 {name:'Custom Software',art:'software',href:'/contact?type=Custom%20Software',description:'Business systems, dashboards and internal tools tailored to the people who use them.'},
 {name:'Cloud & API',art:'cloud',href:'/contact?type=Architecture%20%26%20Cloud',description:'Backend services, practical integrations and cloud architecture for your product.'},
 {name:'Security Audits',art:'security',href:'/contact?type=Security%20Review',description:'Authorised application reviews, prioritised findings and practical remediation.'},
];

/** Licensed illustrative photography, not screenshots of client projects or representations of
 * live products. Static WebP prevents extra GPU/rendering overhead. */
function Art({kind}:{kind:ServiceArt}){
 return <picture className={styles.picture}><source media="(max-width:600px)" srcSet={`/projects/service-photos-v1/mobile/${kind}.webp`}/><img className={styles.art} src={`/projects/service-photos-v1/${kind}.webp`} width={756} height={504} alt="" aria-hidden="true" loading="lazy" decoding="async"/></picture>;
}

export default function ServiceArtworkGrid({ detailed = false }: { detailed?: boolean } = {}){
 return <ProjectGalleryMotion className={`${styles.grid}${detailed ? ` ${styles.detailed}` : ''}`} label="Services">
  {offerings.map(service=>{
   const link=<PortfolioLink href={service.href} key={service.art} prefetch={false} className={styles.card} motionCard>
    <div className={styles.plate}><Art kind={service.art}/></div>
    <div className={styles.label}>
     <span className={styles.title}>{service.name}</span>
     <span className={styles.arrow} aria-hidden="true"><svg viewBox="0 0 32 32" width="27" height="27"><path d="M4 16h23m-8-8 8 8-8 8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
    </div>
    {detailed&&<p className={styles.description}>{service.description}</p>}
   </PortfolioLink>;
   return detailed ? <article className={styles.detailCard} key={service.art} id={service.art}>{link}</article> : link;
  })}
 </ProjectGalleryMotion>;
}
