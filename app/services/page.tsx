import { meta } from '@/lib/meta';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import ServiceArtworkGrid from '@/components/studio/ServiceArtworkGrid';
import styles from '@/components/studio/EditorialInterior.module.css';

export const metadata = meta('Services & Engineering Solutions | Hash Decode','Websites, applications, games, custom software, cloud integrations and authorised security reviews.','/services');

const delivery=[
 {name:'Discuss',description:'We understand your goals and agree what the first release needs.'},
 {name:'Design',description:'Review the user journey and a practical implementation plan.'},
 {name:'Build',description:'See working increments and test the main workflows.'},
 {name:'Deliver',description:'Review the release and receive the agreed handover.'},
] as const;

export default function Services(){
 return <div className={styles.page}>
  <header className={styles.intro}>
   <h1>Services.</h1>
   <p>Design, software and engineering for the way your business works.</p>
  </header>
  <section aria-label="Our services"><ServiceArtworkGrid detailed/></section>
  <section className={styles.process} aria-labelledby="delivery-title">
   <h2 id="delivery-title">From idea to release.</h2>
   <ol className={styles.steps}>{delivery.map((step,index)=><li key={step.name}><span className={styles.stepNumber}>{String(index+1).padStart(2,'0')}</span><h3>{step.name}</h3><p>{step.description}</p></li>)}</ol>
  </section>
  <section className={styles.cta} aria-labelledby="services-contact"><div><h2 id="services-contact">Let&apos;s build something.</h2><p>Tell us what you need and we&apos;ll help define the right scope.</p></div><Link href="/contact" className={styles.ctaLink}>Start a project <ArrowUpRight aria-hidden="true" size={22}/></Link></section>
 </div>;
}
