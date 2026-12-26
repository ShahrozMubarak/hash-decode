'use client';
import {useEffect,useRef,useState} from 'react';
import styles from './ReaperHeroStage.module.css';

export default function ReaperHeroStage(){
 const mount=useRef<HTMLDivElement>(null);
 const [status,setStatus]=useState<'loading'|'live'|'unavailable'>('loading');
 useEffect(()=>{
  const el=mount.current;if(!el)return;
  const controller=new AbortController();let started=false;
  const loaded=(state:'live'|'unavailable')=>{
   if(controller.signal.aborted)return;
   setStatus(state);
   const w=window as Window & {__hd_model_ready?:boolean;__hd_model_status?:'live'|'unavailable'};
   w.__hd_model_ready=true;w.__hd_model_status=state;
   window.dispatchEvent(new CustomEvent('hd:model-ready'));
  };
  const observer=new IntersectionObserver(entries=>{
   if(!started&&entries[0]?.isIntersecting){
    started=true;observer.disconnect();
    void import('@/lib/reaper/hero-stage').then(({mountReaperHero})=>{
     if(!controller.signal.aborted)mountReaperHero(el,controller.signal,()=>loaded('live'),()=>loaded('unavailable'));
    }).catch(()=>loaded('unavailable'));
   }
  },{rootMargin:'150px 0px'});
  observer.observe(el);
  return()=>{observer.disconnect();controller.abort();};
 },[]);
 return <div ref={mount} className={styles.stage} role="button" tabIndex={status==='live'?0:-1} aria-label={status==='unavailable'?'Grim Reaper mascot. Static original preview, 3D animation unavailable.':'Grim Reaper. Tap or press Enter to cycle through ten animations.'} aria-disabled={status!=='live'} data-reaper-status={status}>
  {status==='loading'&&<span className={styles.loader} aria-hidden="true"/>}
  {status==='unavailable'&&<img className={styles.staticPreview} src="/models/reaper/original-static.webp" alt="Original Grim Reaper mascot" width={480} height={452} decoding="async"/>}
 </div>;
}
