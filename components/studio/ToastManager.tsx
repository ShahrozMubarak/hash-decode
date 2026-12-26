'use client';

import { useEffect, useState } from 'react';
import { Check, AlertCircle, Info } from 'lucide-react';
import { createToastQueue, type ToastInput, type ToastView } from '@/lib/toast-queue';
import styles from './ToastManager.module.css';

export type { ToastInput as ToastItem };
const SIGN_IN_FLASH = 'hd.toast.signed-in';

export function showToast(toast: ToastInput) {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('hd:toast', { detail: toast }));
}

// The successful login currently performs a full navigation. Keep only a short,
// non-sensitive marker so the next page can acknowledge that confirmed event.
// No session credentials, request fields, or server response details are stored.
export function showSignInSuccessAfterNavigation() {
  try { window.sessionStorage.setItem(SIGN_IN_FLASH, String(Date.now())); } catch { /* optional UI only */ }
}

export default function ToastManager() {
  const [view, setView] = useState<ToastView>(null);
  useEffect(() => {
    const root = document.documentElement;
    const queue = createToastQueue(next => {
      if (next?.phase === 'visible') root.dataset.hdToastActive = 'true';
      else delete root.dataset.hdToastActive;
      setView(next);
    }, () => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const onToast = (event: Event) => queue.push((event as CustomEvent<unknown>).detail);
    window.addEventListener('hd:toast', onToast);
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const stamp = Number(window.sessionStorage.getItem(SIGN_IN_FLASH));
        window.sessionStorage.removeItem(SIGN_IN_FLASH);
        if (stamp > 0 && Date.now() >= stamp && Date.now() - stamp < 15000) {
          queue.push({ type: 'success', title: 'Signed in', message: 'You are signed in.' });
        }
      } catch { /* optional UI only */ }
    });
    return () => {
      active = false;
      window.removeEventListener('hd:toast', onToast);
      queue.dispose();
      delete root.dataset.hdToastActive;
    };
  }, []);

  const item = view?.item;
  const label = item ? [item.title, item.message].filter(Boolean).join('. ') : '';
  const Icon = item?.type === 'success' ? Check : item?.type === 'error' ? AlertCircle : Info;
  return <div className={styles.host}>
    {/* Separate permanent live regions for polite confirmations and errors. */}
    <div className={styles.srOnly} role="status" aria-live="polite" aria-atomic="true">{view?.phase === 'visible' && item?.type !== 'error' ? label : ''}</div>
    <div className={styles.srOnly} role="alert" aria-live="assertive" aria-atomic="true">{view?.phase === 'visible' && item?.type === 'error' ? label : ''}</div>
    {item && view && (
      <div className={styles.container} aria-hidden="true" data-toast-phase={view.phase}>
        <div key={item.id} className={styles.pill} data-kind={item.type}>
          <Icon size={15} strokeWidth={2.3} className={styles.icon} />
          <span className={styles.label}>{item.title || item.message}</span>
        </div>
      </div>
    )}
  </div>;
}
