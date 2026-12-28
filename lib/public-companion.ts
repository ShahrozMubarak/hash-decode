/** Only public studio page routes get the shared Manta companion.
 * Home now includes the assistant launcher; admin, APIs, static demos and unrelated routes stay untouched.
 */
export function showPublicCompanion(path: string | null | undefined): boolean {
  if (!path) return false;
  return path==='/' || /^\/(?:about|blog|contact|expertise|portfolio|privacy|services|studio|work)\/?$/.test(path)
    || /^\/(?:blog|lab|portfolio|work)\/[^/]+\/?$/.test(path);
}
