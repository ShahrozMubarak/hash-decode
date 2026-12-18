import Link from 'next/link';
import { Start, Work } from '@/components/studio/StudioSections';
import { listProjects } from '@/lib/studio-data';
import { meta } from '@/lib/meta';

export const metadata = meta('Work | Hash Decode', 'Explore websites and software built by Hash Decode.', '/portfolio');
export const revalidate = 300;
export default async function Portfolio() {
  const projects = await listProjects();
  const clients = projects.filter(p => p.kind !== 'Studio concept');
  const concepts = projects.filter(p => p.kind === 'Studio concept');
  return <div className="hd-studio">
    <section className="hd-bound hd-inner">
      <p className="hd-label">Portfolio</p><h1>Our work</h1>
      <Work projects={clients}/>
      {!!concepts.length && <><h2>Studio concepts</h2><Work projects={concepts}/></>}
      <Link className="hd-more" href="/tools">Explore our free tools ↗</Link>
    </section>
    <Start/>
  </div>;
}
