import { meta } from '@/lib/meta';
import { description } from '@/lib/offering';
import { ServicesList, Start } from '@/components/studio/StudioSections';

export const metadata = meta('Services | Hash Decode', description, '/services');
export default function Services() {
  return <div className="hd-studio">
    <section className="hd-bound hd-inner">
      <p className="hd-label">Our services</p>
      <h1>What do you need?</h1>
      <p className="hd-lead">Choose a service to start your brief. If you need a few things, tell us about them in the same message.</p>
      <ServicesList full/>
    </section>
    <Start/>
  </div>;
}
