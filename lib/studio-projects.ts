export interface StudioProject {
  slug: string;
  title: string;
  eyebrow: string;
  desc: string;
  palette: 'midnight' | 'violet' | 'teal' | 'cloud' | 'mint' | 'peach' | 'lilac';
  ctaText: string;
  ctaHref: string;
  ctaVariant?: 'coral' | 'azure' | 'dark' | 'white';
  image?: string;
  domain?: string;
  liveUrl?: string;
  reverse?: boolean;
  isUtility?: boolean;
}

export const studioProjects: StudioProject[] = [
  {
    slug: 'cadillac-showroom',
    title: 'Formula One Concept',
    eyebrow: 'Studio concept · Interactive 3D',
    desc: 'An independent interactive Formula One-inspired showroom with a cinematic entrance, explorable car parts and responsive chapter navigation.',
    palette: 'peach',
    ctaText: 'Explore concept',
    ctaHref: '/portfolio/cadillac-showroom',
    image: '/projects/studio-concepts/cadillac-showroom.jpg',
  },
  {
    slug: 'foolish-arc',
    title: 'Foolish Arc',
    eyebrow: 'E-commerce & identity',
    desc: 'Full e-commerce platform with custom checkout, inventory synchronization, and bespoke brand aesthetics.',
    palette: 'cloud',
    ctaText: 'Visit site',
    ctaHref: 'https://foolisharc.com',
    ctaVariant: 'coral',
    image: '/projects/portfolio-thumbnails/foolish-arc.svg',
    domain: 'foolisharc.com',
    liveUrl: 'https://foolisharc.com',
    reverse: false,
  },
  {
    slug: 'octo-hive',
    title: 'Octo Hive',
    eyebrow: 'Studio concept · Workflow dashboard',
    desc: 'A visual agent coordination dashboard with a central hub, task lanes, handoffs and explicit verification states.',
    palette: 'cloud',
    ctaText: 'Explore concept',
    ctaHref: '/portfolio/octo-hive',
    image: '/projects/studio-concepts/octo-hive.svg',
  },
  {
    slug: 'hashgym',
    title: 'HashGym',
    eyebrow: 'Gym management SaaS',
    desc: 'Multi-tenant gym management SaaS with instant check-ins, automated membership dues ledger, and digital member passes.',
    palette: 'mint',
    ctaText: 'Visit site',
    ctaHref: 'https://hashgym.hashdecode.com',
    ctaVariant: 'coral',
    image: '/projects/portfolio-thumbnails/hashgym.svg',
    domain: 'hashgym.hashdecode.com',
    liveUrl: 'https://hashgym.hashdecode.com',
    reverse: true,
  },
  {
    slug: 'hash-roofing',
    title: 'Hash Roofing',
    eyebrow: 'Construction & client portal',
    desc: 'Roof installation and repair platform featuring an instant roof price estimator, inspections, and a live client portal.',
    palette: 'lilac',
    ctaText: 'Visit site',
    ctaHref: 'https://hashroofing.hashdecode.com',
    ctaVariant: 'coral',
    image: '/projects/portfolio-thumbnails/hash-roofing.svg',
    domain: 'hashroofing.hashdecode.com',
    liveUrl: 'https://hashroofing.hashdecode.com',
    reverse: true,
  },
  {
    slug: 'pioneer-salt',
    title: 'Pioneer Salt',
    eyebrow: 'E-commerce & retail',
    desc: 'Direct-to-consumer storefront for pure Khewra Himalayan pink salt, culinary slabs, grinders, and gift sets with order tracking.',
    palette: 'peach',
    ctaText: 'Visit site',
    ctaHref: 'https://pioneersalt.hashdecode.com',
    ctaVariant: 'coral',
    image: '/projects/portfolio-thumbnails/pioneer-salt.svg',
    domain: 'pioneersalt.hashdecode.com',
    liveUrl: 'https://pioneersalt.hashdecode.com',
    reverse: false,
  },
];
