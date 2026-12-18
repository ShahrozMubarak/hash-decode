'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LiquidGlassSwitch } from './LiquidGlassSwitch';
import { InkTransitionLayer } from './InkTransitionLayer';
import { INK_TRANSITION_DURATION_MS, type ThemeMode, type InkOrigin } from './inkTransition';

export default function ThemeControl() {
  const [theme,setTheme] = useState<ThemeMode>('light');
  const [ink,setInk] = useState<{origin:InkOrigin; progress:number; color:string} | null>(null);
  const frame = useRef(0);
  useEffect(() => {
    function sync() {
      let dark = document.documentElement.dataset.theme === 'dark';
      try { dark = localStorage.getItem('hd-theme') === 'dark'; } catch {}
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
      setTheme(dark ? 'dark' : 'light');
    }
    sync();
    window.addEventListener('storage',sync);
    return () => { cancelAnimationFrame(frame.current); window.removeEventListener('storage',sync); };
  },[]);
  function toggle(origin:InkOrigin) {
    const next = theme === 'light' ? 'dark' : 'light';
    const apply = () => {
      document.documentElement.dataset.theme = next;
      setTheme(next);
      try { localStorage.setItem('hd-theme',next); } catch {}
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !CSS.supports('mask-image','url(#test)')) return apply();
    const start = performance.now();
    let applied = false;
    function draw(now:number) {
      const progress = Math.min(1,(now-start)/INK_TRANSITION_DURATION_MS);
      if (!applied && progress >= .68) { apply(); applied = true; }
      if (progress >= 1) { setInk(null); return; }
      setInk({origin,progress,color:next === 'dark' ? '#161616' : '#fafaf8'});
      frame.current = requestAnimationFrame(draw);
    }
    draw(start);
  }
  return <>
    <span className="hd-switch"><LiquidGlassSwitch theme={theme} size="compact" disabled={!!ink} onToggle={toggle}/></span>
    {ink && createPortal(<InkTransitionLayer active progress={Math.min(1,ink.progress/.8)}
      origin={ink.origin} viewportWidth={window.innerWidth} viewportHeight={window.innerHeight} seed={7} reducedMotion={false}>
      <div style={{width:'100%',height:'100%',background:ink.color,opacity:Math.min(1,(1-ink.progress)/.30)}}/>
    </InkTransitionLayer>,document.body)}
  </>;
}
