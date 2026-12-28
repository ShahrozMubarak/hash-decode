'use client';
import {useEffect,useRef} from 'react';
import {readPerformanceTier} from '@/lib/performance-tier';
import styles from './LandingAccents.module.css';

/** Bounded, non-blocking ripple on non-interactive landing surfaces only. */
export function LandingWaterRipples(){
 const root=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const el=root.current,host=el?.parentElement;if(!el||!host)return;
  const media=matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)');
  let last=0,x=-1000,y=-1000,index=0;
  const rings=Array.from(el.children) as HTMLElement[];
  const cancel=()=>rings.forEach(r=>r.getAnimations().forEach(a=>a.cancel()));
  const move=(event:PointerEvent)=>{
   if(event.pointerType!=='mouse'||!media.matches||document.hidden||readPerformanceTier()==='economy'||!(event.target instanceof Element)||event.target.closest('a,button,input,textarea,select,video,canvas,[data-velocity-film],[data-image-expansion]'))return;
   const now=performance.now();if(now-last<135||Math.hypot(event.clientX-x,event.clientY-y)<30)return;
   last=now;x=event.clientX;y=event.clientY;const ring=rings[index++%rings.length];
   ring.getAnimations().forEach(a=>a.cancel());ring.style.left=`${x}px`;ring.style.top=`${y}px`;
   ring.animate([{opacity:0,transform:'translate(-50%,-50%) scale(.35)'},{opacity:.42,offset:.22},{opacity:0,transform:'translate(-50%,-50%) scale(1.55)'}],{duration:760,easing:'ease-out'});
  };
  host.addEventListener('pointermove',move,{passive:true});media.addEventListener('change',cancel);document.addEventListener('visibilitychange',cancel);
  return()=>{host.removeEventListener('pointermove',move);media.removeEventListener('change',cancel);document.removeEventListener('visibilitychange',cancel);cancel();};
 },[]);
 return <div className={styles.ripples} ref={root} aria-hidden="true">{[0,1,2,3].map(i=><i key={i}/>)}</div>;
}

export function EditorialStroke(){
 const el=useRef<SVGSVGElement>(null);
 useEffect(()=>{
  const svg=el.current;if(!svg)return;
  const observer=new IntersectionObserver(([entry])=>{svg.dataset.drawn=String(entry.isIntersecting);},{threshold:.15});
  observer.observe(svg.parentElement??svg);return()=>observer.disconnect();
 },[]);
 return <svg ref={el} className={styles.stroke} viewBox="0 0 330 540" fill="none" aria-hidden="true"><path pathLength="1" d="M-65 26 C48 -19 241 -9 253 91 C266 188 26 148 40 253 C55 351 260 276 264 385 C269 467 144 525 -30 484" stroke="#4e88e9" strokeWidth="9" strokeLinecap="round"/></svg>;
}
