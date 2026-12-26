'use client';
import {useEffect} from 'react';
import {readPerformanceTier,readEconomyMotionAllowed,watchPerformanceTier} from '@/lib/performance-tier';

/** One native observer for the economical HOME experience. No initial hiding,
 * scroll listeners, timeline loop, extra image requests, or new renderer. */
export default function ResponsiveStage(){
 useEffect(()=>{
  const root=document.querySelector<HTMLElement>('.landing.original-composition');
  if(!root||!('IntersectionObserver' in window))return;
  const seen=new WeakSet<Element>();
  let observer:IntersectionObserver|null=null;
  const marked=new Set<HTMLElement>();
  const reset=()=>{
   observer?.disconnect();observer=null;
   delete root.dataset.hdEconomyMotion;
   for(const el of marked){delete el.dataset.hdEconomySeen;}
   marked.clear();
  };
  const update=()=>{
   const enabled=readPerformanceTier()==='economy'&&readEconomyMotionAllowed();
   if(!enabled){reset();return;}
   if(observer)return;
   root.dataset.hdEconomyMotion='on';
   const kinds=new Map<Element,string>();
   const add=(selector:string,kind:string)=>root.querySelectorAll<HTMLElement>(selector).forEach(el=>{if(!seen.has(el))kinds.set(el,kind);});
   add('#services [data-project-card] > div:first-child, #work [data-project-card] > a > div:first-child','media');
   add('#services [data-project-card] > div:nth-child(2), #work [data-project-card] > a > div:nth-child(2)','caption');
   add('#work .hd-section-header, #team .hd-section-header, #faq .hd-container > div > div:first-child','heading');
   add('#team .home-team-portrait, [data-image-expansion] figure picture, [data-portal-chapter][data-mode="static"] > img','portrait');
   observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
     if(!entry.isIntersecting)continue;
     const el=entry.target as HTMLElement;
     // A keyboard-focused element must never enter a travelling state.
     if(!el.matches(':focus-within')&&!el.closest('[data-project-card]:focus-within')){
      el.dataset.hdEconomySeen=kinds.get(el)??'heading';marked.add(el);
     }
     seen.add(el);observer?.unobserve(el);
    }
   },{threshold:.12});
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
