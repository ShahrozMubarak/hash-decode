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
  const observer=new IntersectionObserver(([entry])=>{svg.dataset.drawn=String(entry.isIntersecting);if(svg.parentElement)svg.parentElement.dataset.editorialSeen=String(entry.isIntersecting);},{threshold:.15});
  observer.observe(svg.parentElement??svg);return()=>observer.disconnect();
 },[]);
 return <svg ref={el} className={styles.stroke} viewBox="0 0 1600 650" preserveAspectRatio="none" fill="none" aria-hidden="true">
   <defs><linearGradient id="hd-editorial-color" x1="0%" y1="20%" x2="100%" y2="80%"><stop className={styles.flowStop} offset="0%" stopColor="#4d83ef"/><stop className={styles.flowStop} offset="50%" stopColor="#ff7668"/><stop className={styles.flowStop} offset="100%" stopColor="#71bcdd"/></linearGradient></defs>
   <path pathLength="1"  vectorEffect="non-scaling-stroke" d="M-90 106 C57 -20 264 12 264 139 C264 251 48 243 50 372 C53 514 325 606 550 554 C785 500 894 351 1115 366 C1340 381 1487 592 1695 420" stroke="url(#hd-editorial-color)" strokeWidth="12" strokeLinecap="round"/>
   <path pathLength="1" vectorEffect="non-scaling-stroke" className={styles.strokeSecondary} d="M1110 -35 C1201 91 1385 10 1496 126 C1618 255 1402 300 1434 412 C1465 520 1573 547 1690 563" stroke="url(#hd-editorial-color)" strokeWidth="8" strokeLinecap="round"/>
  </svg>;
}
