'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from "react-dom";
import styles from './BrandIntroReveal.module.css';
import {readPerformanceTier,watchPerformanceTier} from '@/lib/performance-tier';

type IntroWindow = Window & {
  __hd_intro_seen?: boolean;
};

type Phase = 'hidden' | 'loading' | 'revealing';
const QUESTION = 'Need a website, app or software?';
const TYPE_START = 180;
const TYPE_END = 1890;
const STORY_END = 3600;
const REVEAL_MS = 420;

/**
 * A bounded first-load/refresh decorative brand reveal.
 * It never owns document focus, scrolling, or pointer input; the short story
 * finishes on its own clock, and any user interaction dismisses it.
 */
export default function BrandIntroReveal() {
  const ownsIntro = useRef(false);
  const [phase, setPhase] = useState<Phase>('hidden');
  const [typed, setTyped] = useState('');

  // Actual typed characters, time-keyed to the small decorative search scene.
  // No input element, user data, request, or simulated form action.
  useEffect(() => {
    if (phase !== 'loading') return;
    const start = performance.now();
    let frame = 0;
    let previous = -1;
    const tick = (now: number) => {
      const count = Math.min(QUESTION.length, Math.max(0, Math.floor((now - start - TYPE_START) / (TYPE_END - TYPE_START) * QUESTION.length)));
      if (count !== previous) { previous = count; setTyped(QUESTION.slice(0, count)); }
      if (count < QUESTION.length) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase]);

  useLayoutEffect(() => {
    const w = window as IntroWindow;
    if (!ownsIntro.current) {
      if (w.__hd_intro_seen) return;
      ownsIntro.current = true;
      w.__hd_intro_seen = true;
    }

    const reduced = w.matchMedia('(prefers-reduced-motion: reduce)');
    if (readPerformanceTier()==='economy' || reduced.matches || document.documentElement.dataset.motion === 'off' || w.location.hash || w.scrollY > 5) return;
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (navigation?.type === 'back_forward' || (navigation && new URL(navigation.name).pathname !== w.location.pathname)) return;
    const hero = document.getElementById('overview');
    if (!hero) return;
    hero.dataset.heroIntro = 'waiting';

    let closed = false;
    let completionTimer: ReturnType<typeof setTimeout> | undefined;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;
    const settle = () => {
      clearTimeout(settleTimer);
      hero.dataset.heroIntro = 'settled';
    };

    const hide = () => {
      closed = true;
      clearTimeout(releaseTimer);
      clearTimeout(completionTimer);
      settle();
      setPhase('hidden');
    };
    const reveal = () => {
      if (closed) return;
      closed = true;
      clearTimeout(releaseTimer);
      setPhase('revealing');
      completionTimer = setTimeout(() => {
        setPhase('hidden');
        if (reduced.matches || document.documentElement.dataset.motion === 'off') { settle(); return; }
        hero.dataset.heroIntro = 'playing';
        settleTimer = setTimeout(settle, 2700);
      }, REVEAL_MS);
    };
    const preferenceChange = () => { if (reduced.matches || readPerformanceTier()==='economy' || document.documentElement.dataset.motion === 'off') hide(); };
    const stopPerformance=watchPerformanceTier(preferenceChange);

    setPhase('loading');
    w.addEventListener('pointerdown', hide, { passive: true, capture: true });
    w.addEventListener('wheel', hide, { passive: true, capture: true });
    w.addEventListener('scroll', hide, { passive: true });
    w.addEventListener('keydown', hide, { capture: true });
    document.addEventListener('focusin', hide, { capture: true });
    reduced.addEventListener('change', preferenceChange);

    const releaseTimer = setTimeout(reveal, STORY_END);

    return () => {
      clearTimeout(releaseTimer);
      clearTimeout(completionTimer);
      w.removeEventListener('pointerdown', hide, true);
      w.removeEventListener('wheel', hide, true);
      w.removeEventListener('scroll', hide);
      settle();
      w.removeEventListener('keydown', hide, true);
      document.removeEventListener('focusin', hide, true);
      reduced.removeEventListener('change', preferenceChange);
      stopPerformance();
    };
  }, []);

  // A body portal escapes transformed / isolated landing layers.
  // Returning null before activation also keeps the server render inert.
  if (phase === "hidden") return null;
  return createPortal(
    <div
      className={styles.intro}
      data-intro-phase={phase}
      aria-hidden="true"
    >
      <div className={styles.panel}>
        <div className={styles.camera}>
          <div className={styles.search}>
            <svg className={styles.searchIcon} width="25" height="25" viewBox="0 0 24 24" fill="none">
              <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.9" />
              <path d="M15.3 15.3 20 20" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
            </svg>
            <span className={styles.query}><span>{typed}</span><i className={styles.caret} /></span>
            <span className={styles.send}>
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none">
                <path d="M6 12H18M13 7L18 12L13 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <svg className={styles.cursor} width="29" height="34" viewBox="0 0 29 34" fill="none">
              <path d="M4 3L25 21L15 22L10 31L4 3Z" fill="#142d49" stroke="#fff" strokeWidth="1.7" strokeLinejoin="round" />
            </svg>
          </div>
          <div className={styles.reply}>
            <span className={styles.replyMark}>#</span>
            <span>You&apos;re in the right place.</span>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
