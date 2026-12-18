import Link from 'next/link';
import { ArrowDown, ArrowRight } from 'lucide-react';
import type { Project, Founder } from '@/lib/studio-defaults';
import { faq } from '@/lib/landing-content';
import { ServicesList, Start, Work } from './StudioSections';
import HashModel from './HashModel';
import AboutTeamGrid from './AboutTeamGrid';

type Props = { projects: Project[]; founders: Founder[]; intro: string };
export default function MotionLanding({ projects, founders, intro }: Props) {
  const selected = projects.filter(p => p.kind !== 'Studio concept' && p.slug !== 'hash-decode-studio').slice(0,4);
  return <div className="hd-studio">
    <section className="hd-bound hd-hero" id="studio">
      <div className="hd-opening">
        <p className="hd-label">Software studio in Lahore</p>
        <h1>Websites, apps<br/>and software<span>.</span></h1>
        <p className="hd-lead">{intro || 'We design and build tools for your business, then help you reach customers with digital marketing and video editing.'}</p>
        <div className="hd-actions">
          <Link className="hd-action" href="/contact">Start a project <ArrowRight size={18}/></Link>
          <a className="hd-more" href={selected.length ? '#work' : '#services'}>{selected.length ? 'See our work' : 'Our services'} <ArrowDown size={17}/></a>
        </div>
      </div>
      <HashModel/>
    </section>
    <section className="hd-bound hd-block" id="services">
      <div className="hd-heading"><h2>What we do</h2><Link href="/services">All services ↗</Link></div>
      <ServicesList/>
    </section>
    {!!selected.length && <section className="hd-night" id="work">
      <div className="hd-bound hd-block">
        <div className="hd-heading"><h2>Selected work</h2><Link href="/portfolio">All projects ↗</Link></div>
        <Work projects={selected}/>
      </div>
    </section>}
    {!!founders.length && <section className="hd-bound hd-block" id="team">
      <div className="hd-heading"><h2>Meet the team</h2><Link href="/about">About us ↗</Link></div>
      <AboutTeamGrid founders={founders}/>
    </section>}
    <section className="hd-bound hd-block hd-faq" id="faq">
      <h2>Before we start</h2>
      <div>{faq.map(([question, answer]) => <details key={question}>
        <summary>{question}</summary><p>{answer}</p>
      </details>)}</div>
    </section>
    <Start/>
  </div>;
}
