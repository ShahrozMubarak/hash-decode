import type { Founder } from '@/lib/studio-defaults';

export default function AboutTeamGrid({founders = []}: {founders?: Founder[]}) {
  return <div className="hd-people">{founders.map(person =>
    <article key={person.id} data-reveal="up">
      <div className="hd-portrait">{person.image ?
        <img src={person.image} alt="" loading="lazy" decoding="async"/> :
        <span>{person.name.split(/\s+/).slice(0,2).map(part => part[0]).join('')}</span>}</div>
      <h3>{person.url ? <a href={person.url}>{person.name} ↗</a> : person.name}</h3>
      <p>{person.role}</p>
      {person.bio && <details><summary>About {person.name.split(' ')[0]}</summary><p>{person.bio}</p>
        {person.quote && <blockquote>“{person.quote}”</blockquote>}</details>}
    </article>)}</div>;
}
