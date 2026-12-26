'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {readPerformanceTier,readEconomyMotionAllowed} from '@/lib/performance-tier';
import { useEffect, useRef, useState, type MouseEvent, type ComponentProps, type ReactNode } from 'react';

export const CARD_ROUTE_TRANSITION = 'hd:card-route-transition';
const COVER_MS = 350;
const ART_COVER_MS = 410;
const LITE_COVER_MS = 220;
export type CardRouteArt = { source: string; left: number; top: number; width: number; height: number; radius: string };
export type CardRouteDetail = { art: CardRouteArt | null; pathname: string; lightweight?: boolean };

function selectedArt(anchor: HTMLAnchorElement): CardRouteArt | null {
  // Compact screens use the stable brand wipe rather than magnifying a crop.
  if (window.matchMedia('(max-width: 720px)').matches) return null;
  const img = anchor.querySelector('img');
  if (!img?.complete || !img.naturalWidth || !img.parentElement) return null;
  const source = new URL(img.currentSrc || img.src, window.location.href);
  if (source.origin !== window.location.origin) return null;
  const rect = img.parentElement.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0 || rect.bottom <= 0 || rect.top >= innerHeight) return null;
  return {source: source.href,left: rect.left,top: rect.top,width: rect.width,height: rect.height,radius: getComputedStyle(img.parentElement).borderRadius};
}

/** Deliberate card navigation, not a loading simulation. A very short native
 * route handoff follows the exit; modified clicks and reduced motion remain native. */
type RouteLinkProps = Omit<ComponentProps<typeof Link>, 'href' | 'children' | 'onClick'> & {
  href: string;
  children: ReactNode;
  motionCard?: boolean;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
};

export default function PortfolioLink({ href, children, motionCard, onClick, ...linkProps }: RouteLinkProps) {
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    const restore = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; setLeaving(false); };
    window.addEventListener('pageshow', restore);
    window.addEventListener('popstate', restore);
    return () => { window.removeEventListener('pageshow', restore); window.removeEventListener('popstate', restore); if (timer.current) clearTimeout(timer.current); };
  }, []);
  function activate(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    const lightweight=readPerformanceTier()==='economy';
    if ((lightweight && (window.location.pathname!=='/' || !readEconomyMotionAllowed())) || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || document.documentElement.dataset.motion === 'off' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const destination = new URL(href, window.location.href);
    if (destination.origin !== window.location.origin || destination.hash || destination.pathname === window.location.pathname || event.currentTarget.target === '_blank' || event.currentTarget.hasAttribute('download')) return;
    event.preventDefault();
    if (timer.current) return;
    // Only portfolio cases share their selected image with the destination.
    // Contact/service navigation uses the quiet matte curtain.
    const art = !lightweight && destination.pathname.startsWith('/portfolio/') ? selectedArt(event.currentTarget) : null;
    if (!window.dispatchEvent(new CustomEvent<CardRouteDetail>(CARD_ROUTE_TRANSITION, { cancelable: true, detail: { art, pathname: destination.pathname, lightweight } }))) return;
    setLeaving(true);
    timer.current = setTimeout(() => { timer.current = null; setLeaving(false); router.push(href); }, lightweight ? LITE_COVER_MS : art ? ART_COVER_MS : COVER_MS);
  }
  return <Link {...linkProps} href={href} onClick={activate} data-project-card={motionCard ? true : undefined} data-project-leaving={leaving ? 'true' : undefined}>{children}</Link>;
}
