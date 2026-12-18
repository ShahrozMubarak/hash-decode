import Link from 'next/link';
import { ArrowUpRight, ArrowRight } from 'lucide-react';
import { offerings } from '@/lib/offering';
import type { Project } from '@/lib/studio-defaults';

export function ServicesList({ full = false }) {
  return <div className="hd-directory">{offerings.map(({id,name,text,includes},i) =>
    <Link key={id} id={id} className="hd-line" data-reveal="up"
      href={full ? '/contact?type=' + encodeURIComponent(name) : '/services#' + id}>
      <span>0{i+1}</span><h3>{name}</h3>
      <div><p>{text}</p>{full && <p><strong>{includes}</strong></p>}</div>
      <ArrowUpRight aria-hidden="true"/>
    </Link>)}</div>;
}

export function Work({ projects }: { projects: Project[] }) {
  return <div className="hd-work">{projects.map(p =>
    <article key={p.slug} data-reveal="up">
      <a href={p.url || '/portfolio/' + p.slug} target={p.url ? '_blank' : undefined} rel="noopener noreferrer">
        <div className="hd-cover">{p.image ? <img loading="lazy" decoding="async" src={p.image} alt=""/> : <span>{p.title.slice(0,2)}</span>}</div>
        <h3>{p.title} <ArrowUpRight aria-hidden="true"/></h3>
      </a>
      <p>{p.summary}</p>
    </article>)}</div>;
}

export function Start() {
  return <section className="hd-bound hd-start" id="brief">
    <h2>What are you<br/>working on?</h2>
    <Link className="hd-action" href="/contact">Tell us about it <ArrowRight size={19}/></Link>
  </section>;
}
