import OwnerSession from '@/components/studio/OwnerSession';
import OwnerDashboard from '@/components/studio/OwnerDashboard';
import { requireOwner } from '@/lib/owner-session';
import { HttpError } from '@/lib/http';
import { ownerReleaseEnabled, OWNER_UNAVAILABLE_MESSAGE } from '@/lib/owner-release';
import type { Metadata } from 'next';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Owner workspace | Hash Decode', robots: { index: false, follow: false } };
export default async function AdminPage() {
  if (!ownerReleaseEnabled()) return <section className="owner-login" aria-labelledby="owner-unavailable-heading"><a href="/" className="owner-brand">Hash Decode</a><p className="eyebrow">Octo · Owner workspace</p><h1 id="owner-unavailable-heading">Temporarily unavailable.</h1><p>{OWNER_UNAVAILABLE_MESSAGE} The public website remains available.</p><a href="/">Return to Hash Decode</a></section>;
  try { await requireOwner(); }
  catch (error) {
    if (error instanceof HttpError && error.status === 401) return <OwnerSession/>;
    return <><p role="alert" className="owner-notice">The owner workspace is temporarily unavailable. Please try signing in again later.</p><OwnerSession/></>;
  }
  return <OwnerDashboard/>;
}
