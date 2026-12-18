import AboutTeamGrid from '@/components/studio/AboutTeamGrid';
import { Start } from '@/components/studio/StudioSections';
import { studioCopy, listFounders } from '@/lib/studio-data';
import { description } from '@/lib/offering';
import { meta } from '@/lib/meta';

export const metadata = meta('About Hash Decode', description, '/about');
export const revalidate = 300;
export default async function About() {
  const [copy, founders] = await Promise.all([studioCopy(), listFounders()]);
  return <div className="hd-studio">
    <section className="hd-bound hd-inner">
      <p className="hd-label">About us</p>
      <h1>Hash Decode</h1>
      <p className="hd-lead">{copy.about && copy.about !== 'Hash Decode is a software and web-security studio.' ? copy.about : description}</p>
      {!!founders.length && <div id="team"><h2>Our team</h2><AboutTeamGrid founders={founders}/></div>}
    </section>
    <section className="hd-night"><div className="hd-bound hd-block">
      <h2>How we work</h2>
      <div className="hd-steps">
        <div><h3>01 / Plan</h3><p>We talk about your audience, agree on a budget and decide what the first version needs.</p></div>
        <div><h3>02 / Review</h3><p>You see a working demo or a first cut and tell us what to change.</p></div>
        <div><h3>03 / Deliver</h3><p>We check the final work together, hand over files and access, and agree on any ongoing support.</p></div>
      </div>
    </div></section>
    <Start/>
  </div>;
}
