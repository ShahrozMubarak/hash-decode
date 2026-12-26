'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './MantaSilkShowcase.module.css';

type MantaStatus = 'loading' | 'live' | 'unavailable';

export default function MantaSilkShowcase() {
  const mount = useRef<HTMLButtonElement>(null);
  const [mounted, setMounted] = useState(false);
  const [status, setStatus] = useState<MantaStatus>('loading');
  const [mode, setMode] = useState('Glide');

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => {
    const element = mount.current;
    if (!mounted || !element) return;
    const controller = new AbortController();
    const update = (state: MantaStatus) => {
      if (!controller.signal.aborted) setStatus(state);
    };
    // One tiny client-only renderer. No viewport-sized canvas or duplicate scene.
    void import('@/lib/manta/showcase-stage').then(({ mountMantaShowcase }) => {
      if (!controller.signal.aborted) {
        mountMantaShowcase(
          element, controller.signal,
          () => update('live'), () => update('unavailable'),
          (next) => { if (!controller.signal.aborted) setMode(next); },
        );
      }
    }).catch(() => update('unavailable'));
    return () => controller.abort();
  }, [mounted]);

  if (!mounted) return null;
  return createPortal(
    <button ref={mount} type="button"
      className={styles.stage}
      data-manta-status={status}
      aria-label={status === 'unavailable'
        ? 'Manta Silk mascot. 3D animation unavailable.'
        : `Manta Silk: ${mode}. Activate to cycle original animations. Escape to stop.`}
      title={status === 'unavailable' ? 'Manta Silk — static preview' : 'Manta Silk · Tap for next animation'}
      disabled={status !== 'live'}>
      {status !== 'live' && <span className={styles.fallback} aria-hidden="true" />}
    </button>,
    document.body,
  );
}
