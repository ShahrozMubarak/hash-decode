import { getDb } from './db';
import { ownerReleaseEnabled, OWNER_UNAVAILABLE_CODE, OWNER_UNAVAILABLE_MESSAGE } from './owner-release';
import { assertOrigin, HttpError } from './http';
import { sha256, randomToken, equal, decrypt, validTotpStep } from './security-crypto.mjs';
import { getClientIp, ipHash } from './abuse';

export const cookieName = '__Host-hd_admin';
export const fallbackCookieName = 'hd_admin';
export const legacyCookieName = '__Host-hd_admin';
export const sessionSeconds = 43200;

export interface Owner {
  _id: string;
  email: string;
  passwordHash: string;
  totpSecret: string;
  lastTotpStep: number;
  recoveryHashes: string[];
  credentialVersion: string;
  failures: number;
  lockLevel: number;
  lockedUntil?: Date;
}

export interface Session {
  tokenHash: string;
  csrf: string;
  ownerId: string;
  credentialVersion: string;
  createdAt: Date;
  lastSeenAt: Date;
  expiresAt: Date;
  uaHash: string;
  ipPrefixHash: string;
  reauthenticatedAt?: Date;
}

function isLocalDevelopmentRequest(req?: Request) {
  if (!req || !['development', 'test'].includes(process.env.NODE_ENV || '')) return false;
  try {
    const url = new URL(req.url);
    return url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  } catch { return false; }
}

// The request-less server page has no trusted URL. Use explicit server configuration,
 // never Host or forwarded headers, so an HTTP development session can reopen safely.
export function ownerPageRequest(headers: HeadersInit) {
  return new Request(process.env.APP_ORIGIN || "https://hashdecode.com", { headers });
}

export function assertOwnerReleaseAccess(req?: Request) {
  const origin = req ? new URL(req.url).origin : undefined;
  if (!ownerReleaseEnabled(process.env, origin)) throw new HttpError(503, OWNER_UNAVAILABLE_CODE, OWNER_UNAVAILABLE_MESSAGE);
}

export function assertOwnerLoginOrigin(req: Request) {
  assertOwnerReleaseAccess(req);
  const url = new URL(req.url);
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "http:" || !loopback) return;
  if (!isLocalDevelopmentRequest(req) || process.env.APP_ORIGIN !== url.origin) {
    throw new HttpError(503, "LOCAL_OWNER_ORIGIN", "Local owner sign-in requires development mode and APP_ORIGIN set to this exact HTTP loopback origin. Restart the local development server after configuring it.");
  }
}

export function getToken(cookies: string | null, req?: Request) {
  if (!cookies) return null;
  const parts = cookies.split(';').map((p) => p.trim());
  const names = isLocalDevelopmentRequest(req) ? [cookieName, fallbackCookieName] : [cookieName];
  for (const name of names) {
    const match = parts.find((p) => p.startsWith(name + '='));
    if (match) {
      const token = match.slice(name.length + 1);
      if (/^[a-f0-9]{64}$/.test(token)) return token;
    }
  }
  return null;
}

export function sessionCookie(token: string, age = sessionSeconds, req?: Request) {
  if (isLocalDevelopmentRequest(req)) {
    return `${fallbackCookieName}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}`;
  }
  return `${cookieName}=${token}; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}`;
}

export function sessionFresh(session: Session, now = Date.now()) {
  const expiresMs = new Date(session.expiresAt).getTime();
  const lastSeenMs = new Date(session.lastSeenAt).getTime();
  return expiresMs > now && lastSeenMs > now - 30 * 60000;
}

export async function requireOwner(req?: Request, write = false): Promise<Session> {
  assertOwnerReleaseAccess(req);
  let request = req;
  if (!request) {
    const { headers } = await import('next/headers');
    request = ownerPageRequest(await headers());
  }
  const token = getToken(request.headers.get('cookie'), request);
  if (!token) throw new HttpError(401, 'UNAUTHORIZED', 'Sign in to continue.');
  const db = await getDb();
  const session = await db.collection<Session>('sessions').findOne({ tokenHash: sha256(token) });
  if (!session || !sessionFresh(session)) {
    throw new HttpError(401, 'UNAUTHORIZED', 'Sign in to continue.');
  }
  const owner = await db
    .collection<Owner>('adminUsers')
    .findOne({ _id: 'owner', credentialVersion: session.credentialVersion });
  if (!owner || !owner.totpSecret || session.ownerId !== 'owner') throw new HttpError(401, 'UNAUTHORIZED', 'Sign in to continue.');
  if (write) {
    assertOrigin(request);
    if (!equal(request.headers.get('x-csrf-token') || '', session.csrf))
      throw new HttpError(403, 'CSRF', 'Refresh this page and try again.');
  }
  const touched = await db
    .collection<Session>('sessions')
    .updateOne({ tokenHash: session.tokenHash }, { $set: { lastSeenAt: new Date() } });
  if (!touched.matchedCount) throw new HttpError(401, 'UNAUTHORIZED', 'Sign in to continue.');
  return session;
}

export async function consumeSecondFactor(owner: Owner, code: string, allowRecovery = true) {
  assertOwnerReleaseAccess();
  const db = await getDb();
  const step = validTotpStep(decrypt(owner.totpSecret), code, owner.lastTotpStep);
  if (step !== null) {
    const result = await db
      .collection<Owner>('adminUsers')
      .updateOne(
        { _id: 'owner', credentialVersion: owner.credentialVersion, lastTotpStep: { $lt: step } },
        { $set: { lastTotpStep: step } }
      );
    return result.modifiedCount === 1;
  }
  if (allowRecovery && /^[a-f0-9]{32}$/.test(code)) {
    const result = await db
      .collection<Owner>('adminUsers')
      .updateOne(
        { _id: 'owner', credentialVersion: owner.credentialVersion, recoveryHashes: sha256(code) },
        { $pull: { recoveryHashes: sha256(code) } }
      );
    return result.modifiedCount === 1;
  }
  return false;
}

export async function issueSession(req: Request, owner: Owner) {
  assertOwnerReleaseAccess(req);
  const db = await getDb(),
    token = randomToken(),
    now = new Date();
  const ip = getClientIp(req);
  const session: Session = {
    tokenHash: sha256(token),
    csrf: randomToken(),
    ownerId: 'owner',
    credentialVersion: owner.credentialVersion,
    createdAt: now,
    lastSeenAt: now,
    expiresAt: new Date(Date.now() + sessionSeconds * 1000),
    uaHash: sha256(req.headers.get('user-agent') || ''),
    ipPrefixHash: sha256(
      ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip.split('.').slice(0, 3).join('.')
    ),
  };
  await db.collection<Session>('sessions').insertOne(session);
  return { cookie: sessionCookie(token, sessionSeconds, req), session };
}

export async function audit(req: Request, action: string, target = '', detail = '') {
  try {
    await (await getDb()).collection('auditLogs').insertOne({
      action,
      target,
      detail: detail.slice(0, 300),
      requestId: crypto.randomUUID(),
      ipHash: ipHash(req),
      userAgent: (req.headers.get('user-agent') || '').slice(0, 160),
      createdAt: new Date(),
    });
  } catch {
    console.error('Audit logging failed.');
  }
}

export function requireRecent(session: Session, now = Date.now()) {
  const at = session.reauthenticatedAt ? new Date(session.reauthenticatedAt).getTime() : NaN;
  if (!Number.isFinite(at) || at > now || now - at >= 15 * 60000) {
    throw new HttpError(403, 'REAUTH_REQUIRED', 'Verify a fresh authenticator code first. Verification is valid for 15 minutes.');
  }
}
