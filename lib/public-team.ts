/** Shared public display mapping for the four approved v3 portraits.
 * Only upgrade exact legacy asset paths; retain any distinct CMS-provided photo.
 */
const approvedPortraits: Readonly<Record<string, string>> = Object.freeze({
  '/team/shahroz.jpeg': '/team/homepage-portraits-v3/shahroz.jpg',
  '/team/fawad.jpeg': '/team/homepage-portraits-v3/fawad.jpg',
  '/team/junaid.jpeg': '/team/homepage-portraits-v3/junaid.jpg',
  '/team/shahmeer.jpeg': '/team/homepage-portraits-v3/shahmeer.jpg',
});

export function resolvePublicFounderPortrait(image: string): string {
  return Object.hasOwn(approvedPortraits, image) ? approvedPortraits[image] : image;
}

/** Public display order only; never change stored team rows, photos or their relative order. */
const legacyPrimaryPhotos = new Set([
  '/team/shahroz.jpeg',
  '/team/homepage-portraits-v3/shahroz.jpg',
]);

type PublicFounderIdentity = { id: string; name?: string; image?: string };

function primaryFounderIndex<T extends PublicFounderIdentity>(founders: readonly T[]): number {
  const canonical = founders.findIndex(founder => founder.id === 'shahroz-dogar');
  // The current public CMS record has a legacy ID. Require both its verified
  // exact public name and approved existing photo reference, and don't guess
  // when multiple legacy records satisfy these signals.
  const legacy = canonical < 0 ? founders
    .map((founder, index) => founder.name === 'Shahroz Mubarak' && legacyPrimaryPhotos.has(founder.image ?? '') ? index : -1)
    .filter(index => index >= 0) : [];
  return canonical >= 0 ? canonical : legacy.length === 1 ? legacy[0] : -1;
}

/** A single qualified record, shared by public portrait ordering and badge. */
export function getPublicPrimaryFounder<T extends PublicFounderIdentity>(founders: readonly T[]): T | null {
  const position = primaryFounderIndex(founders);
  return position < 0 ? null : founders[position];
}

export function prioritizePublicFounderOrder<T extends PublicFounderIdentity>(founders: readonly T[]): T[] {
  const position = primaryFounderIndex(founders);
  if (position <= 0) return [...founders];
  return [...founders.slice(position, position + 1), ...founders.slice(0, position), ...founders.slice(position + 1)];
}
