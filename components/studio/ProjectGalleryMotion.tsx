'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import {readPerformanceTier} from '@/lib/performance-tier';

/** Cards are always visible even before hydration, direct scroll or failed IO.
 * A single observer adds a finite, non-hiding settle once when a card enters. */
export default function ProjectGalleryMotion({className,children,label="Selected projects"}:{className:string;children:ReactNode;label?:string}) {
  const ref=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const root=ref.current;
    if(readPerformanceTier()==='economy'||!root||!('IntersectionObserver' in window)||document.documentElement.dataset.motion === 'off'||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries)if(entry.isIntersecting){
        (entry.target as HTMLElement).dataset.projectSeen='true'; observer.unobserve(entry.target);
      }
    },{threshold:.12});
    root.querySelectorAll('[data-project-card]').forEach(el=>observer.observe(el));
    return ()=>observer.disconnect();
  },[]);
  return <div ref={ref} className={className} aria-label={label}>{children}</div>;
}
