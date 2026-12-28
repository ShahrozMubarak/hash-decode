'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './MantaSilkShowcase.module.css';

type MantaStatus = 'loading' | 'live' | 'unavailable';

export default function MantaSilkShowcase({launcher,expanded=false}:{launcher?:()=>void;expanded?:boolean}={}) {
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
      className={`${styles.stage}${launcher?` ${styles.launcher}`:''}`}
      data-manta-status={status}
      data-manta-launcher={launcher?'true':undefined}
      onClick={launcher}
      aria-expanded={launcher?expanded:undefined}
      aria-controls={launcher&&expanded?'manta-visitor-guide':undefined}
      aria-label={launcher?(expanded?'Close Manta chat':'Open Manta chat'):status === 'unavailable'
        ? 'Manta Silk mascot. 3D animation unavailable.'
        : `Manta Silk: ${mode}. Activate to cycle original animations. Escape to stop.`}
      title={launcher?'Ask Manta':status === 'unavailable' ? 'Manta Silk — static preview' : 'Manta Silk · Tap for next animation'}
      disabled={!launcher&&status !== 'live'}>
      {status !== 'live' && <span className={styles.fallback} aria-hidden="true" />}{launcher&&<span className={styles.askLabel}>Ask Manta</span>}
    </button>,
    document.body,
  );
}
