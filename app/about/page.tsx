import AboutTeamGrid from '@/components/studio/AboutTeamGrid';
import { studioCopy, listFounders } from '@/lib/studio-data';
import { meta } from '@/lib/meta';
import Link from 'next/link';
import { Shield, KeyRound, Award, Code2, Cpu, FileCheck, ArrowUpRight, Plus } from 'lucide-react';
import styles from './AboutPage.module.css';

export const revalidate = 300;
export const metadata = meta(
  'About Hash Decode | Software Design & Security Studio',
  'Learn about Hash Decode, founded by Shahroz Mubarak. Independent software engineering, clean code, and authorized security audits.',
  '/about'
);

const techStack = [
  'TypeScript', 'Next.js', 'React', 'Node.js', 'Python',
  'MongoDB Atlas', 'PostgreSQL', 'Cloudflare Workers', 'Three.js / WebGL',
  'Docker', 'Tailwind CSS', 'Zero Trust TLS'
];

const studioProtections = [
  {
    icon: Shield,
    title: 'Mutual NDA Protected',
    desc: 'Your proprietary concepts, business logic, and customer data are legally safeguarded before we review architecture or draft a single line of code.',
  },
  {
    icon: KeyRound,
    title: '100% Client IP Ownership',
    desc: 'You receive full ownership of the git repositories, production artifacts, container registries, and cloud infrastructure upon project handover.',
  },
  {
    icon: Award,
    title: 'Fixed Milestones & Transparent Billing',
    desc: 'Every phase is tied to explicit delivery criteria and scheduled milestone releases with zero hidden fees or unplanned hourly overages.',
  },
  {
    icon: Code2,
    title: 'Zero Vendor Lock-in',
    desc: 'Every system is built on standardized, open-source runtimes and vendor-neutral cloud primitives that your in-house team can run anywhere.',
  },
  {
    icon: Cpu,
    title: '30-Day Post-Launch Warranty',
    desc: 'Every production release includes a 30-day dedicated warranty window with priority hotfixes and bug remediation at zero additional cost.',
  },
  {
    icon: FileCheck,
    title: 'Complimentary Security Retesting',
    desc: 'Audit engagements include verified proof-of-concept exploits, actionable remediation steps, and an authorized retest report upon fix implementation.',
  },
];

const principles = [
  { title: 'Clarity over complexity.', desc: 'We speak plain English, not confusing technical jargon. We start with the actual user workflow so the software is intuitive and easy to use.' },
  { title: 'Security by design.', desc: 'Security is not an afterthought. Every form, API, and database query is audited against vulnerabilities before it ever goes live.' },
  { title: 'Client ownership.', desc: 'You own every line of code, every repository, and every cloud credential. We never lock you in, and we provide clean documentation so any engineer can continue our work.' },
  { title: 'Direct engineering.', desc: 'You work directly with the senior engineers designing and building your product. No account managers, no lost translations, no wasted time.' },
];

export default async function About() {
  const [copy, founders] = await Promise.all([studioCopy(), listFounders()]);

  return (
    <div className={styles.page}>
      <header className={styles.intro}>
        <h1>About <span>Hash Decode.</span></h1>
        <p>{copy.about || 'An independent software studio founded by Shahroz Mubarak. We build custom web platforms, digital tools, and secure cloud systems for growing companies.'}</p>
      </header>

      <section className={styles.section} id="team" aria-labelledby="about-team-heading">
        <div className={styles.sectionHead}>
          <h2 id="about-team-heading">Meet the <span>team.</span></h2>
          <p>Independent architects, product designers, and penetration testers who take pride in crafting resilient software.</p>
        </div>
        <AboutTeamGrid founders={founders} />
      </section>

      <section className={styles.principles} id="principles" aria-labelledby="about-values-heading">
        <div className={styles.panelHead}>
          <h2 id="about-values-heading">How we operate.</h2>
          <p>Clear thinking. Straightforward work.</p>
        </div>
        <div className={styles.principleList}>
          {principles.map((principle, number) => (
            <details key={principle.title} className={styles.darkDetail}>
              <summary>
                <span className={styles.num}>0{number + 1}</span>
                <span>{principle.title}</span>
                <Plus className={styles.plus} size={22} aria-hidden="true" />
              </summary>
              <p>{principle.desc}</p>
            </details>
          ))}
        </div>
      </section>

      <section className={styles.section} id="stack" aria-labelledby="about-tech-heading">
        <div className={styles.sectionHead}>
          <h2 id="about-tech-heading">Tools of the <span>craft.</span></h2>
          <p>Modern, battle-tested technologies chosen for speed, reliability, and security.</p>
        </div>
        <ul className={styles.techList}>
          {techStack.map(tech => <li key={tech}>{tech}</li>)}
        </ul>
      </section>

      <section className={styles.section} id="guarantees" aria-labelledby="about-protections-heading">
        <div className={styles.sectionHead}>
          <h2 id="about-protections-heading">Studio <span>protections.</span></h2>
          <p>See the details of our existing studio commitments.</p>
        </div>
        <div className={styles.protectionList}>
          {studioProtections.map(protection => {
            const Icon = protection.icon;
            return (
              <details key={protection.title} className={styles.lightDetail}>
                <summary>
                  <Icon className={styles.protectionIcon} size={22} aria-hidden="true" />
                  <span>{protection.title}</span>
                  <Plus className={styles.plus} size={22} aria-hidden="true" />
                </summary>
                <p>{protection.desc}</p>
              </details>
            );
          })}
        </div>
      </section>

      <div className={styles.contact}>
        <div><h2>Start a project.</h2><p>Tell us what you&apos;re building. We&apos;ll tell you how we can help.</p></div>
        <Link href="/contact" className={styles.contactLink}>Start a project <ArrowUpRight size={20} aria-hidden="true" /></Link>
      </div>
    </div>
  );
}
