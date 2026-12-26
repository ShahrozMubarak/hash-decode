'use client';

import {useEffect,useRef,type ReactNode} from 'react';
import styles from './LayeredReveal.module.css';
import {readPerformanceTier,watchPerformanceTier} from '@/lib/performance-tier';

/** Hold the outgoing section's final viewport while later sections naturally scroll over it. */
export default function LayeredReveal({children}:{children:ReactNode}) {
 const root=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const pair=root.current;
  const outgoing=pair?.firstElementChild;
  if(!pair||!(outgoing instanceof HTMLElement)||!('ResizeObserver' in window))return;
  const desktop=window.matchMedia('(min-width: 850px) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const measure=()=>{
   if(!desktop.matches||readPerformanceTier()==='economy'){delete pair.dataset.layerReady;pair.style.removeProperty('--layer-hold-top');return;}
   pair.style.setProperty('--layer-hold-top',`${Math.min(0,window.innerHeight-outgoing.offsetHeight)}px`);
   pair.dataset.layerReady='true';
  };
  const observer=new ResizeObserver(measure);
  observer.observe(outgoing);
  window.addEventListener('resize',measure,{passive:true});
  desktop.addEventListener('change',measure);
  const stopPerformance=watchPerformanceTier(measure);
  measure();
  return()=>{stopPerformance();observer.disconnect();window.removeEventListener('resize',measure);desktop.removeEventListener('change',measure);delete pair.dataset.layerReady;pair.style.removeProperty('--layer-hold-top');};
 },[]);
 return <div ref={root} className={styles.pair} data-layered-scroll>{children}</div>;
}
