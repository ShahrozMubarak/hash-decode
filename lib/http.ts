import { randomUUID } from 'node:crypto';
import { ConfigurationError } from './db';

export class HttpError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const privateHeaders = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };

export function ok(data: unknown, status = 200, extra: HeadersInit = {}) {
  return Response.json({ ok: true, data }, { status, headers: { ...privateHeaders, ...extra } });
}

export function failure(error: unknown) {
  const requestId = randomUUID();
  const known = error instanceof HttpError;
  const config = error instanceof ConfigurationError;
  const status = known ? error.status : 503;
  const code = known ? error.code : config ? 'CONFIGURATION' : 'UNAVAILABLE';
  // Do not log raw provider/database errors, request bodies or possible connection details.
  console.error(JSON.stringify({ requestId, code, status }));
  return Response.json(
    {
      ok: false,
      error: {
        code,
        message: known
          ? error.message
          : config
          ? 'Service configuration is incomplete. Check DEPLOY.md.'
          : 'The service is unavailable. Please try again.',
        requestId,
      },
    },
    { status, headers: privateHeaders }
  );
}

export function assertOrigin(req: Request) {
  const reject = () => new HttpError(403, 'ORIGIN', 'Request denied.');
  const originHeader = req.headers.get('origin');
  if (!originHeader) throw reject();
  let origin: URL, target: URL;
  try { origin = new URL(originHeader); target = new URL(req.url); }
  catch { throw reject(); }
  // Browser Origin is a canonical scheme + authority, not a path, userinfo or forwarded header.
  if (!['http:', 'https:'].includes(origin.protocol) || originHeader !== origin.origin) throw reject();
  const configured = new Set<string>();
  const add = (value: string | undefined, hostOnly = false) => {
    if (!value) return;
    try {
      const url = new URL(hostOnly ? 'https://' + value.trim() : value.trim());
      if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password) configured.add(url.origin);
    } catch { /* invalid configuration cannot expand origins */ }
  };
  add(process.env.APP_ORIGIN);
  add(process.env.VERCEL_URL, true);
  add(process.env.VERCEL_PROJECT_PRODUCTION_URL, true);
  const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname);
  if (process.env.NODE_ENV === 'production' && (isLocal || origin.protocol !== 'https:') && !configured.has(origin.origin)) throw reject();
  if (origin.origin !== target.origin && !configured.has(origin.origin)) throw reject();
}

export async function readJson(req: Request, max = 20480): Promise<Record<string, unknown>> {
  if (req.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json')
    throw new HttpError(415, 'CONTENT_TYPE', 'Send a JSON request.');
  const reader = req.body?.getReader();
  if (!reader) throw new HttpError(400, 'INPUT', 'Missing request body.');
  let size = 0;
  const chunks: Uint8Array[] = [];
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      throw new HttpError(413, 'BODY_SIZE', 'This request is too large.');
    }
    chunks.push(value);
  }
  try {
    const value: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error();
    return value as Record<string, unknown>;
  } catch {
    throw new HttpError(400, 'INPUT', 'Invalid request body.');
  }
}
