'use client';

import { useEffect, useRef, useState } from 'react';
import PortfolioLink from './PortfolioLink';
import { ArrowUpRight, X } from 'lucide-react';
import styles from './LandingNavigation.module.css';
import StudioThemeSwitch from './theme/StudioThemeSwitch';

const routes = [ ['Projects', '/portfolio'], ['Services', '/services'], ['About', '/about'], ['Contact', '/contact'] ] as const;

export default function LandingNavigation({ pathname = "/" }: { pathname?: string }) {
  const header = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [opening, setOpening] = useState(true);
  const isLanding = pathname === "/";

  useEffect(() => {
    if (!isLanding) return;
    const update = () => {
      const hero = document.getElementById('overview');
      const cover = document.getElementById('services');
      const rail = header.current?.offsetHeight ?? 73;
      setOpening(window.scrollY <= 24);
      setScrolled(cover ? cover.getBoundingClientRect().top <= rail : hero ? hero.getBoundingClientRect().bottom <= rail : window.scrollY > 12);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    return () => { window.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
  }, [isLanding]);

  useEffect(() => () => { if (closeTimer.current) clearTimeout(closeTimer.current); }, []);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [open]);

  function showMenu() {
    if (dialog.current?.open) return;
    setClosing(false);
    dialog.current?.showModal();
    setOpen(true);
  }

  function finishClose() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
    dialog.current?.close();
    setOpen(false);
    setClosing(false);
    trigger.current?.focus({ preventScroll: true });
  }

  function hideMenu() {
    if (closing || !dialog.current?.open) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { finishClose(); return; }
    setClosing(true);
    closeTimer.current = setTimeout(finishClose, 180);
  }

  return (
    <header ref={header} className={styles.header} data-landing={isLanding} data-opening={isLanding && opening} data-scrolled={!isLanding || scrolled}>
      <nav className={styles.nav} aria-label="Main navigation">
        <PortfolioLink href="/" className={styles.brand} data-hd-toast-shift="desktop" aria-label="Hash Decode home">
          <img src="/logo.png" width="30" height="30" alt="" decoding="async" />
          <span>HASH<span className={styles.decode}>DECODE</span></span>
        </PortfolioLink>
        {isLanding && <p className={styles.summary} aria-hidden="true">We build websites, apps and digital experiences that move businesses forward.</p>}
        <div className={styles.actions} data-hd-toast-shift="desktop">
          <PortfolioLink href="/contact" className={styles.contact}>{isLanding ? "Let’s talk" : "Start a project"} <ArrowUpRight size={16} aria-hidden="true" /></PortfolioLink>
          <StudioThemeSwitch />
          <button ref={trigger} type="button" className={styles.toggle} aria-label="Open navigation" aria-haspopup="dialog" aria-expanded={open} aria-controls="landing-navigation-menu" onClick={showMenu}>
            <span>Menu</span><span className={styles.bars} aria-hidden="true"><i /><i /></span>
          </button>
        </div>
      </nav>
      <dialog ref={dialog} id="landing-navigation-menu" className={styles.dialog} data-closing={closing} aria-label="Studio navigation" onCancel={event => { event.preventDefault(); hideMenu(); }} onClose={() => { setOpen(false); setClosing(false); }} onClick={event => { if (event.target === dialog.current) hideMenu(); }}>
        <div className={styles.panel}>
          <div className={styles.menuTop}>
            <span className={styles.menuBrand}>Menu</span>
            <button type="button" className={styles.close} aria-label="Close navigation" onClick={hideMenu}><X size={24} aria-hidden="true" /></button>
          </div>
          <nav aria-label="Studio navigation links" className={styles.menuLinks}>
            {routes.map(([name, url], index) => <PortfolioLink key={url} href={url} onClick={finishClose} className={styles.menuLink} aria-current={pathname===url || pathname.startsWith(url+"/") ? "page" : undefined} style={{ animationDelay: `${index * 25}ms` }}><span>{name}</span><ArrowUpRight size={25} aria-hidden="true" /></PortfolioLink>)}
          </nav>
        </div>
      </dialog>
    </header>
  );
}
