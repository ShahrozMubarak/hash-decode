'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { CARD_ROUTE_TRANSITION, type CardRouteDetail } from './PortfolioLink';
import styles from './CardRouteTransition.module.css';

/** The persistent matte curtain only reacts to explicit card activation.
 * Existing normal links and native Back/Forward keep their ordinary behavior.
 * A short fail-safe releases the non-interactive curtain if a route is slow. */
export default function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const curtain = useRef<HTMLDivElement | null>(null);
  const previousPath = useRef(pathname);
  const pendingPath = useRef<string | null>(null);
  const historyPath = useRef<string | null>(null);
  const expiry = useRef<ReturnType<typeof setTimeout> | null>(null);
  const revealTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const reset = useRef(() => {
    if (expiry.current) clearTimeout(expiry.current);
    if (revealTimer.current) clearTimeout(revealTimer.current);
    expiry.current = revealTimer.current = null;
    const el = curtain.current;
    el?.removeAttribute('data-route-phase');
    el?.removeAttribute('data-route-art');
    el?.removeAttribute('data-route-lightweight');
    el?.replaceChildren();
    el?.removeAttribute('style');
    document.documentElement.removeAttribute('data-hd-card-scroll');
  });
  const reveal = useRef(() => {
    const el = curtain.current;
    if (el?.dataset.routePhase !== 'cover') return;
    if (expiry.current) clearTimeout(expiry.current);
    expiry.current = null;
    el.dataset.routePhase = 'reveal';
    revealTimer.current = setTimeout(reset.current, 480);
  });

  useEffect(() => {
    // Keep the curtain outside the animated main stacking context so the wipe
    // covers the navbar and viewport even when the clicked card is far below it.
    const overlay = document.createElement('div');
    overlay.className = styles.curtain;
    overlay.setAttribute('aria-hidden', 'true');
    document.body.appendChild(overlay);
    curtain.current = overlay;
    const start = (event: Event) => {
      const el = curtain.current;
      if (!el || document.documentElement.dataset.motion === 'off' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (el.dataset.routePhase === 'cover') { event.preventDefault(); return; }
      reset.current();
      const detail = (event as CustomEvent<CardRouteDetail>).detail;
      pendingPath.current = detail?.pathname ?? null;
      historyPath.current = null;
      // Prevent the global smooth-scroll setting from animating the router's
      // scroll reset while the new page appears. Back/Forward are untouched.
      document.documentElement.dataset.hdCardScroll = 'true';
      if(detail?.lightweight)el.dataset.routeLightweight='true';
      const art = detail?.art;
      if (art) {
        const image = document.createElement('img');
        image.src = art.source;
        image.alt = '';
        image.className = styles.art;
        el.append(image);
        el.style.setProperty('--card-x', `${art.left}px`);
        el.style.setProperty('--card-y', `${art.top}px`);
        el.style.setProperty('--card-width', `${art.width}px`);
        el.style.setProperty('--card-height', `${art.height}px`);
        el.style.setProperty('--card-radius', art.radius);
        el.dataset.routeArt = 'true';
      }
      el.dataset.routePhase = 'cover';
      expiry.current = setTimeout(reveal.current, 1000);
    };
    const clear = () => { pendingPath.current = null; reset.current(); };
    const onHistory = () => { historyPath.current = location.pathname; clear(); };
    window.addEventListener(CARD_ROUTE_TRANSITION, start);
    window.addEventListener('pageshow', clear);
    window.addEventListener('popstate', onHistory);
    return () => {
      window.removeEventListener(CARD_ROUTE_TRANSITION, start);
      window.removeEventListener('pageshow', clear);
      window.removeEventListener('popstate', onHistory);
      clear();
      overlay.remove();
      curtain.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    // Native history restoration and intentional hash destinations must win.
    const traversing = historyPath.current === pathname;
    historyPath.current = null;
    if (traversing || location.hash) return;
    const publicRoute = !/^\/(?:admin|portal|octo|shahroz)(?:\/|$)/.test(pathname);
    if (!publicRoute) return;
    const explicitCardPush = pendingPath.current === pathname;
    pendingPath.current = null;
    // Newly pushed public routes are always at their beginning before paint.
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    if (explicitCardPush) {
      document.documentElement.dataset.hdCardScroll = 'true';
      const covering = curtain.current?.dataset.routePhase === 'cover';
      reveal.current();
      if (!covering) revealTimer.current = setTimeout(reset.current, 480);
    }
  }, [pathname]);

  return <div key={pathname} className="hd-page-transition">{children}</div>;
}
