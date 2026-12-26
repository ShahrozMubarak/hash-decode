import type { Entry } from './cms';

import { founderName } from './public-founder';
export { founderName, publisherName } from './public-founder';

export type ProjectArticle = Entry & {
  projectSlug: string;
  description: string;
  author: typeof founderName;
  publicationDate: string;
};
const publicationDate = '2026-12-26T00:00:00.000Z';
const article = (projectSlug: string, title: string, description: string, image: string, body: string): ProjectArticle => ({
  id: 'project-' + projectSlug,
  projectSlug,
  kind: 'post',
  title,
  label: 'Project story',
  description,
  body: body.trim(),
  image,
  url: '',
  status: 'published',
  author: founderName,
  publicationDate,
  updated: Date.parse(publicationDate),
});

/** Studio-authored, static public case notes. These do not assert client outcomes,
 * expose private data, or replace existing CMS articles. */
export const projectArticles: readonly ProjectArticle[] = [
  article('cadillac-showroom', 'Formula One Concept: a showroom in 3D',
    'Explore how an independent Formula One-inspired interactive car concept uses real 3D geometry, component chapters and cinematic motion.',
    '/projects/studio-concepts/cadillac-showroom.jpg', `
The Formula One Concept is a Hash Decode studio experiment in interactive vehicle presentation. Rather than presenting a car through a conventional gallery of photographs, the visitor enters a real-time showroom and explores its individual parts. It is an independent concept, not a commissioned or official Formula One or Cadillac experience.

The problem

A complex product is often easiest to understand when visitors can move around it and inspect the component that interests them. A full three-dimensional experience, however, can become slow or confusing on ordinary computers and mobile devices. Our goal was to make an explorable car feel cinematic without requiring the visitor to learn a complicated interface.

What we built

The showroom uses a real glTF model rendered through Three.js and WebGL. An animated arrival introduces the vehicle, and component chapters let a visitor focus on meaningful areas of the car. The navigation is responsive and supports keyboard interaction. A lighter geometry profile reduces the amount of model data downloaded and processed, and the design includes reduced-motion behavior. The project is a working local concept whose interactive sample can be opened from its portfolio page.

Try it

Open the interactive demo in the case study, watch the introduction, then choose a component or chapter. The focus moves from the full vehicle to the selected area. Return to the overview to explore another part. This is a visualization rather than an engineering simulation; it is not official CAD and should not be used for technical specifications.

The underlying fan-made 2026 Cadillac MAC-26 model is by Dave Love SketchFab (@Tyler_Dave), licensed CC BY 4.0. Hash Decode adapted the geometry and presentation, while the original model rights and attribution remain intact. The detailed credit and license are linked from the case study.
`),
  article('foolish-arc', 'Foolish Arc: an online storefront',
    'A look at the responsive, brand-led storefront and product discovery journey behind Foolish Arc.',
    '/projects/portfolio-lusion-v2/foolish-arc.webp', `
Foolish Arc is a brand-led online commerce project in the Hash Decode portfolio. The idea behind its digital experience is simple: the website should express a recognizable visual identity while keeping the path from browsing a collection to shopping understandable.

The problem

A storefront has two jobs that can pull in different directions. It needs enough visual character to express the brand, and it needs to make products easy to find. A dramatic homepage is only useful if visitors can still understand what is available, navigate between products and reach the next step without friction. The same design also has to work on a smaller phone screen, where attention and space are limited.

What we built

The project brings together a visual product catalogue, a responsive storefront and a checkout journey. The creative direction emphasizes product imagery and a clear hierarchy rather than filling the page with parallel calls to action. Responsive layouts allow the same information to be presented differently across device sizes. Navigation and visual transitions connect the individual sections without obscuring their purpose.

How to explore it

The project case study contains a link to the public website. Visitors can browse the brand's collection, examine the available products and follow the shopping flow. Product details, availability, prices and order conditions are determined by the storefront itself at the time of a purchase.

The portfolio records the design and development work, not independently measured conversion rates or guaranteed performance results. The brand's products and identity remain its own; this article explains the website experience rather than claiming ownership of the customer business.
`),
  article('octo-hive', 'Octo Hive: a personal work dashboard',
    'Organize everyday tasks, projects, AI conversation links and evidence in a local-first personal workspace with explicit progress.',
    '/projects/studio-concepts/octo-hive.svg', `
Octo Hive is a Hash Decode personal-workspace project, developed to make everyday work and multiple parallel tasks easier to follow. The current personal workspace is a working browser-based prototype for organizing tasks, notes and evidence. It is not an autonomous AI orchestration service.

The problem

Work can become scattered across notes, files and AI conversations. An active task may be blocked; a finished document may still need review; and a completed step can be difficult to find again. A practical workspace should help people see what they need to do, capture what has changed and distinguish a stated result from the evidence that supports it.

What we built

Octo Hive Personal provides a task inbox where a user can create and edit tasks, organize them by project, choose a due date, priority and status, and keep checklists, notes and supporting evidence together. A task can include a link to an AI conversation. The workspace can also help a user copy a prompt and open the relevant official AI tool, leaving the actual conversation and submission under the user's control.

The browser stores the workspace locally so the user's entries persist after a page reload. The interactive sample supports desktop and narrow phone layouts; it also includes a confirmed reset option. The earlier visual coordination concept demonstrates named work lanes, handoffs and verification states using fictional data.

Try the workspace

Open the personal workspace from the project case study. Create a sample task, add a checklist or note, and update its priority or status. You can attach a relevant conversation link and return to the dashboard later to find the record again.

The current MVP has no direct AI API connection or automatic agent execution. Opening a tool or copying a prompt does not submit a conversation on your behalf. Local browser storage is not a cloud account or cross-device sync service, and the public sample does not expose private task or account information.
`),
  article('hashgym', 'HashGym: simpler gym management',
    'How HashGym organizes member records, membership dates, fees and everyday gym staff workflows into a web application.',
    '/projects/portfolio-lusion-v2/hashgym.webp', `
HashGym is a purpose-built gym management application from the Hash Decode portfolio. Its goal is to reduce the number of separate tools staff need to use at the front desk and make the status of a member's subscription easier to understand.

The problem

A gym has a recurring operational cycle. Members join, membership periods renew or expire, staff record fees, and the owner needs to understand the current records. Keeping these details in disconnected spreadsheets or handwritten notes can make it difficult to find the relevant member and keep the information consistent. It also creates more work when staff need to explain a renewal date or review a fee record.

What we built

HashGym brings membership records, membership dates, fees and routine staff operations into a web-based interface. Different workflows are organized around the relevant member information, so the application supports the staff's everyday task rather than forcing them to assemble the answer from several separate records. The project has a dedicated staff-facing experience and a public entry point through the portfolio.

How to explore it

Use the link on the HashGym case study to open the product website. Authorized gym staff can use their own account to access the workflows available to them. This article does not provide an account, demonstrate real member information, or claim to process a payment. A gym considering the software can enquire about the features and deployment arrangement suitable for its facility.

The case study describes the intended workflows and existing product interface. It does not claim a quantified reduction in waiting time, automatic integrations with particular hardware, or independently verified revenue improvements. Those outcomes depend on the actual facility and its deployment.
`),
  article('hash-roofing', 'Hash Roofing: a clearer enquiry journey',
    'A roofing-services website that presents installation and repair information, cost-estimation guidance and a client-facing enquiry journey.',
    '/projects/portfolio-lusion-v2/hash-roofing.webp', `
Hash Roofing is a roofing services web project in the Hash Decode portfolio. It is designed around the questions that homeowners and other property owners have when considering installation or repair: what services are available, what the next step looks like and how to make an enquiry.

The problem

Roofing work is not an ordinary online purchase. Requirements vary with the building, the condition of the existing roof, the materials and the scope of the work. A customer may not know enough to ask for a final quote immediately. The digital experience therefore needs to communicate the services clearly, provide useful starting information and make the transition to a real conversation straightforward.

What we built

The project includes a responsive service website, a cost-estimation experience and client-facing workflows. The site brings roofing installation and repair information into a single digital location, with an enquiry journey designed to help visitors understand the options before contacting the service provider. The structure is intended to be readable across desktop and mobile layouts.

How to use the site

Visit the website from its project case study, explore the services and use the available cost-estimation or enquiry features where applicable. A cost estimate is a starting point rather than a binding quotation or a substitute for professional inspection. The roofing provider is responsible for assessing site conditions, confirming the scope and agreeing the actual terms of the work.

This portfolio entry covers the web platform and its interface. It does not claim measured reductions in quotation turnaround, validate structural conditions or guarantee a price. The roofing services and business operations remain separate from Hash Decode's software and web development work.
`),
  article('pioneer-salt', 'Pioneer Salt: a digital product collection',
    'A responsive retail storefront project designed to present Himalayan pink salt products and simplify online product browsing.',
    '/projects/portfolio-lusion-v2/pioneer-salt.webp', `
Pioneer Salt is a digital retail project in the Hash Decode portfolio. Its storefront presents Himalayan pink salt products in a structured, image-led shopping experience. The focus is on making a physical product collection understandable online without asking visitors to read through unrelated information.

The problem

A retail site for a product with different sizes, uses and forms must help customers distinguish between its offerings. Someone looking for a culinary salt product may have different needs from someone exploring an item for presentation or gifting. Product imagery and clear categories help visitors make that distinction, while a consistent shopping flow makes it easier to move from exploration to the next step.

What we built

The project combines a responsive storefront with curated product categories and a straightforward retail browsing experience. The presentation is built around the products themselves, allowing the visual identity and the collection to work together rather than treating the website as a generic list. Mobile layouts retain the same essential information and navigation while making it easier to explore on a smaller display.

How to explore it

The case study links to the public storefront. Visitors can browse the collection, inspect product descriptions and follow the available shopping journey. Current product specifications, stock, delivery terms, prices and policies are determined by the retailer and should be checked on the actual website before ordering.

Hash Decode's portfolio documents the digital interface and development effort. It does not certify the origin or composition of any particular salt product, guarantee availability, or claim particular sales results. Those matters belong to the retailer and its product documentation.
`),
];

export const projectArticleFor = (projectSlug: string) => projectArticles.find(a => a.projectSlug === projectSlug);
export const authorForArticle = (id: string) => projectArticles.find(a => a.id === id);
