'use client';
import {useEffect} from 'react';
import {readLandingMotionMode,watchPerformanceTier} from '@/lib/performance-tier';

/** One native observer for low-cost HOME motion when scroll timelines are unsupported or the device is constrained. No initial hiding,
 * scroll listeners, timeline loop, extra image requests, or new renderer. */
export default function ResponsiveStage(){
 useEffect(()=>{
  const root=document.querySelector<HTMLElement>('.landing.original-composition');
  if(!root||!('IntersectionObserver' in window))return;
  const seen=new WeakSet<Element>();
  const compact=()=>matchMedia('(max-width:849px), (pointer:coarse)').matches;
  let observer:IntersectionObserver|null=null;
  let mode:'off'|'blocked'|'on'|'hybrid'='off';
  const marked=new Set<HTMLElement>();
  const reset=()=>{
   observer?.disconnect();observer=null;
   delete root.dataset.hdEconomyMotion;
   mode='off';
   for(const el of marked){delete el.dataset.hdEconomySeen;}
   marked.clear();
  };
  const update=()=>{
   const next=readLandingMotionMode();
   if(next===mode&&(observer||next==='blocked'||next==='off'))return;
   reset();
   if(next==='off')return;
   mode=next;
   root.dataset.hdEconomyMotion=next;
   if(next==='blocked')return;
   const kinds=new Map<Element,string>();
   const add=(selector:string,kind:string)=>root.querySelectorAll<HTMLElement>(selector).forEach(el=>{if(compact()||!seen.has(el))kinds.set(el,kind);});
   if(next==='on'||next==='hybrid'){
    add('#services [data-project-card] > div:first-child, #work [data-project-card] > a > div:first-child','media');
   add('#services [data-project-card] > div:nth-child(2), #services [data-project-card] > p, #work [data-project-card] > a > div:nth-child(2)','caption');
   add('#work .hd-section-header, #team .hd-section-header, #faq .hd-container > div > div:first-child','heading');
   add('#team .home-team-portrait, [data-portal-chapter][data-mode="static"] > img','portrait');
   }
   // The full desktop keeps the actual scroll-driven expansion frame.
   if(next==='on')add('[data-image-expansion] figure picture','portrait');
   if(compact()){add('#services [aria-label="Ways to work with HashDecode"] > a, [aria-label="Creative and engineering approach"] > article','card');
    if(!CSS.supports('animation-timeline:view()'))add('[data-velocity-film] video','reel');}

   observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
     const el=entry.target as HTMLElement;
     if(!entry.isIntersecting){if(compact()){delete el.dataset.hdEconomySeen;marked.delete(el);}continue;}
     if(entry.intersectionRatio<.18||marked.has(el))continue;
     // A keyboard-focused element must never enter a travelling state.
     if(!el.matches(':focus-within')&&!el.closest('[data-project-card]:focus-within')){
      el.dataset.hdEconomySeen=kinds.get(el)??'heading';marked.add(el);
     }
     seen.add(el);if(!compact())observer?.unobserve(el);
    }
   },{threshold:[0,.18]});
   for(const el of kinds.keys())observer.observe(el);
  };
  const stop=watchPerformanceTier(update);
  update();
  return()=>{stop();reset();};
 },[]);
 return null;
}
export function MobileCrystal(){ return null; }
export function MobileDotted(){ return null; }
