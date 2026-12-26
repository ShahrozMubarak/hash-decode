import Link from 'next/link';
import type { CSSProperties } from 'react';
import JourneyControl from './JourneyControl';
import { defaultFounders, type Project, type Founder } from '@/lib/studio-defaults';
import { getPublicPrimaryFounder, prioritizePublicFounderOrder } from '@/lib/public-team';
import founderBadge from './FounderBadge.module.css';
import ProjectGallery from './ProjectGallery';
import type { SocialLinks } from '@/lib/cms';
import type { StudioProject } from '@/lib/studio-projects';
import ResponsiveStage from './ResponsiveStage';
import BrandIntroReveal from './BrandIntroReveal';
import ReaperHeroStage from './ReaperHeroStage';
import LayeredReveal from './LayeredReveal';
import HeroParallaxManager from './HeroParallaxManager';
import HeroAmbientField from './HeroAmbientField';
import HeroSoftwarePlates from './HeroSoftwarePlates';
import ServiceArtworkGrid from './ServiceArtworkGrid';
import LandingFAQ from './LandingFAQ';
import ImageExpansionChapter from './ImageExpansionChapter';
import PortalChapter from './PortalChapter';
import ServicesFilm from './ServicesFilm';
import rhythm from './LandingRhythm.module.css';
import Section from './Section';
import Container from './Container';
import SectionHeader from './SectionHeader';
import heroStyles from './ModelOnlyHero.module.css';

const homeFounderPortraits: Readonly<Record<string, string>> = {
  "shahroz-dogar": "/team/homepage-portraits-v3/shahroz.jpg",
  "junaid-tariq": "/team/homepage-portraits-v3/junaid.jpg",
  "shahmeer-khan": "/team/homepage-portraits-v3/shahmeer.jpg",
  "fawad-feroz": "/team/homepage-portraits-v3/fawad.jpg",
};

export default function MotionLanding({
  founders,
  galleryProjects,
}: {
  galleryProjects?: readonly StudioProject[];
  projects?: Project[];
  founders?: Founder[];
  links?: SocialLinks;
  intro?: string;
  availability?: string;
}) {
  const founderList = prioritizePublicFounderOrder((founders && founders.length > 0) ? founders : defaultFounders);
  const primaryFounder = getPublicPrimaryFounder(founderList);
  return (
    <div className={`landing original-composition ${rhythm.rhythm}`}>
      <div className="story-backdrop" aria-hidden="true" />
      <JourneyControl />
      <ResponsiveStage />
      <BrandIntroReveal />

      <div className={rhythm.heroCover}>
      {/* HERO RUNWAY */}
      <section className={`hero-runway ${heroStyles.hero}`} id="overview" data-station="Overview">
        <div className="hero-sheet">
          <HeroParallaxManager />
          <HeroAmbientField />
          <HeroSoftwarePlates />
          <div className={heroStyles.displayWord} aria-hidden="true"><span className={heroStyles.buildBase}>BUILD</span>{Array.from({length:8},(_,i)=><span className={heroStyles.buildSlice} style={{'--slice':i} as CSSProperties} key={i}>BUILD</span>)}</div>

          {/* Hero Centered Content (Apple-Style) */}
          <div className="wrap hero-centered-column">
            <h1 className="sr-only">Hash Decode — custom software, websites and application security</h1>

            {/* HERO STAGE: Transparent robot container */}
            <div className="hero-stage-card is-visible" aria-label="Autonomous Studio Agent Stage">
              <div className="hero-stage-card__inner">
                <div className="hero-stage-card__content">
                  <figure className="hero-robot-wrapper">
                    <div className="specimen-visual" id="hero-model-anchor">
                      <ReaperHeroStage />
                    </div>
                    <div className="hero-ground-shadow" aria-hidden="true" />
                  </figure>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 1. SERVICE ARTWORK GRID */}
      <Section id="services" bg="white" pad="regular" data-station="Services" aria-label="Services">
        <Container>
          <ServiceArtworkGrid />
        </Container>
      </Section>

      </div>

      <PortalChapter />
      <ImageExpansionChapter />
      <ServicesFilm />

      <LayeredReveal>
      {/* 3. WORK / PROJECTS (black section, 3 dark widecards) */}
      <Section id="work" bg="white" pad="regular" data-station="Work">
        <Container className="hd-project-gallery-container">
          <SectionHeader title={<><span className="hd-accent-navy">Studio</span> concepts.</>} />

          <ProjectGallery projects={galleryProjects} />

          {/* Work Action Button */}
          <div className="section-rule-action" style={{ marginTop: 'var(--s-6)', textAlign: 'center' }}>
            <Link className="hd-btn-secondary" href="/portfolio">
              <span className="btn-label">View all projects</span>
            </Link>
          </div>
        </Container>
      </Section>


      {/* Team portraits, simplified on the homepage. */}
      <Section id="team" bg="white" pad="regular" data-station="Team">
        <Container>
          <SectionHeader title={<>Meet the <span className="hd-accent-navy">team</span>.</>} />
          <div className="home-team-portraits" aria-label="Meet our team" tabIndex={0}>
            {founderList.map((founder) => (
              <figure className={primaryFounder === founder ? `home-team-portrait ${founderBadge.primaryPortrait}` : 'home-team-portrait'} key={founder.id || founder.name}>
                <img src={homeFounderPortraits[founder.id] || founder.image} alt={founder.name} width={560} height={700} loading="lazy" decoding="async" />
                {primaryFounder === founder && <figcaption className={founderBadge.badge}>Developer</figcaption>}
              </figure>
            ))}
          </div>
          <div className="section-rule-action" style={{ marginTop: 'var(--s-6)', textAlign: 'center' }}>
            <Link className="hd-btn-azure" href="/about">
              <span className="btn-label">About the team</span>
            </Link>
          </div>
        </Container>
      </Section>


      {/* Common questions */}
      <section id="faq" data-station="Questions" aria-label="Common questions">
        <Container><LandingFAQ /></Container>
      </section>
      </LayeredReveal>
    </div>
  );
}
