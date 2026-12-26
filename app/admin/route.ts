export const dynamic = 'force-dynamic';

export function GET(request: Request) {
  const url = new URL(request.url);
  return new Response(null, { status: 308, headers: { Location: new URL('/octo', url.origin).href, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } });
}
