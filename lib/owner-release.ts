/** Server-only temporary public-release lock.
 * Unlock requires an intentional reviewed source change and redeployment after
 * private owner credential and database verification; no environment flag,
 * client input, cookie or forwarded host can override the deployed lock. */
export const OWNER_PUBLIC_RELEASE_LOCKED = true;
export const OWNER_UNAVAILABLE_CODE = "OWNER_UNAVAILABLE";
export const OWNER_UNAVAILABLE_MESSAGE = "Owner workspace is temporarily unavailable.";
type ReleaseEnvironment = Record<string, string | undefined>;
export function ownerReleaseEnabled(env: ReleaseEnvironment = process.env, requestOrigin?: string): boolean {
  const hosted = env.NODE_ENV === "production" || env.VERCEL === "1" || Boolean(env.VERCEL_ENV) || env.APP_ENV === "production" || env.APP_ENV === "preview";
  if (hosted) return !OWNER_PUBLIC_RELEASE_LOCKED;
  // Test mode is only for synthetic local fixtures. Normal local owner development
  // must use the explicitly configured exact HTTP loopback origin.
  if (env.NODE_ENV === "test") return true;
  if (env.NODE_ENV !== "development" || !env.APP_ORIGIN) return false;
  try {
    const url = new URL(env.APP_ORIGIN);
    return url.origin === env.APP_ORIGIN && url.protocol === "http:" && ["localhost","127.0.0.1","[::1]"].includes(url.hostname)
      && (requestOrigin === undefined || requestOrigin === url.origin);
  } catch { return false; }
}
export function isOwnerApiPath(path: string): boolean {
  return /^\/api\/(?:session|admin|upload)(?:\/|$)/.test(path);
}
