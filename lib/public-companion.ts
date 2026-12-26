/** Only public studio page routes get the shared Manta companion.
 * Home, admin, APIs, public-static demos and unrelated routes stay untouched.
 */
export function showPublicCompanion(path: string | null | undefined): boolean {
  if (!path) return false;
  return /^\/(?:about|blog|contact|expertise|portfolio|privacy|services|studio|work)\/?$/.test(path)
    || /^\/(?:blog|lab|portfolio|work)\/[^/]+\/?$/.test(path);
}
