'use client';
import {useEffect,useRef,useState} from 'react';
import {readPerformanceTier,watchPerformanceTier,readEconomyMotionAllowed} from '@/lib/performance-tier';
import styles from './VelocityFilm.module.css';

const desktop='/films/velocity/hashdecode-velocity-1080p-hq.mp4';
const mobile='/films/velocity/hashdecode-velocity-720p-hq.mp4';
const economy='/films/velocity/hashdecode-velocity-economy.mp4';

export default function VelocityFilm(){
 const video=useRef<HTMLVideoElement>(null),frame=useRef<HTMLDivElement>(null);
 const seen=useRef(false),paused=useRef(false),manual=useRef(false);
 const [playing,setPlaying]=useState(false),[muted,setMuted]=useState(true);
 const [visible,setVisible]=useState(false),[cueDismissed,setCueDismissed]=useState(false);
 const load=(v:HTMLVideoElement)=>{
  if(!v.getAttribute('src'))v.src=readPerformanceTier()==='economy'?economy:matchMedia('(max-width:750px), (pointer:coarse)').matches?mobile:desktop;
 };
 useEffect(()=>{
  const v=video.current,el=frame.current;if(!v||!el)return;
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const sync=()=>{
   if(!seen.current||document.hidden||paused.current||(!manual.current&&(reduced.matches||readPerformanceTier()==='economy'))){v.pause();return;}
   load(v);if(v.paused)void v.play().catch(()=>{});
  };
  const observer=new IntersectionObserver(entries=>{seen.current=!!entries[0]?.isIntersecting&&entries[0].intersectionRatio>=.25;setVisible(seen.current);sync();},{threshold:[0,.25]});
  observer.observe(el);document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);
  const unwatch=watchPerformanceTier(sync);
  return()=>{observer.disconnect();document.removeEventListener('visibilitychange',sync);reduced.removeEventListener('change',sync);unwatch();v.pause();};
 },[]);
 // Mobile uses true scroll-position progress, including browsers without CSS
 // named timeline support. No scroll capture; an offscreen reel does no work.
 useEffect(()=>{
  const el=frame.current;if(!el)return;
  const compact=matchMedia('(max-width:849px), (pointer:coarse)');
  let raf=0,active=false;
  const measure=()=>{
   raf=0;
   if(!compact.matches||!readEconomyMotionAllowed()){
    delete el.dataset.mobileReelMotion;el.style.removeProperty('--reel-progress');return;
   }
   const rect=el.parentElement!.getBoundingClientRect(),vh=window.innerHeight;
   const progress=Math.max(0,Math.min(1,(vh*.87-rect.top)/Math.max(1,vh*.57)));
   el.dataset.mobileReelMotion='true';el.style.setProperty('--reel-progress',String(.70+.30*progress));
  };
  const schedule=()=>{if(!raf)raf=requestAnimationFrame(measure);};
  const onScroll=()=>{if(active)schedule();};
  const watch=new IntersectionObserver(entries=>{active=entries[0]?.isIntersecting??false;schedule();},{rootMargin:'120px'});
  watch.observe(el.parentElement!);window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',schedule,{passive:true});const unwatch=watchPerformanceTier(schedule);schedule();
  return()=>{watch.disconnect();window.removeEventListener('scroll',onScroll);window.removeEventListener('resize',schedule);unwatch();cancelAnimationFrame(raf);};
 },[]);
 const toggle=()=>{
  const v=video.current;if(!v)return;
  if(!v.paused){paused.current=true;v.pause();return;}
  paused.current=false;manual.current=true;load(v);void v.play().catch(()=>{});
 };
 const sound=()=>{const v=video.current;if(!v)return;setCueDismissed(true);v.muted=!v.muted;setMuted(v.muted);};
 const enableSound=()=>{const v=video.current;if(!v)return;setCueDismissed(true);manual.current=true;paused.current=false;load(v);v.muted=false;setMuted(false);void v.play().catch(()=>{});};
 return <section className={styles.chapter} data-velocity-film aria-label="HashDecode Velocity studio reel">
   <div className={styles.introCard}>
    <div><span className={styles.kicker}>HASHDECODE / IN MOTION</span><h2>Ideas don't stand still.</h2></div>
    <p>A glimpse into our world of design, motion and digital engineering.</p>
   </div>
   <div className={styles.runway}>
    <div className={styles.stage}>
     <div className={styles.frame} ref={frame}>
      <video ref={video} width="1920" height="1080" poster="/films/velocity/poster.jpg" muted={muted} loop playsInline preload="none"
       aria-label="HashDecode Velocity, 20-second studio motion reel" onClick={()=>{if(muted)enableSound();}} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onVolumeChange={e=>setMuted(e.currentTarget.muted)}/>
      {visible&&muted&&!cueDismissed&&<button className={styles.soundCue} type="button" onClick={enableSound} aria-label="Click to play the reel with sound">
       <svg className={styles.tapHand} viewBox="0 0 40 40" width="32" height="32" fill="none" aria-hidden="true"><circle cx="17" cy="9" r="6" stroke="currentColor" strokeWidth="1.5" opacity=".5"/><path d="M17 23V9a2.8 2.8 0 0 1 5.6 0v10l2.3-1.4a3 3 0 0 1 4.4 2.2l.1 1 1.3-.4a3.1 3.1 0 0 1 3.8 3v4c0 5-3.8 9-9 9h-3.6c-2.6 0-4.8-1.1-6.3-3.2l-6.2-8.8a2.8 2.8 0 0 1 4.1-3.8l3.5 3.4Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"/></svg>
       <span>Click for sound</span>
      </button>}
      <div className={styles.controls}>
       <button type="button" onClick={toggle} aria-label={playing?'Pause Velocity film':'Play Velocity film'}>{playing?'Pause':'Play'}</button>
       <button type="button" onClick={sound} aria-label={muted?'Unmute Velocity film':'Mute Velocity film'}>{muted?'Sound off':'Sound on'}</button>
      </div>
     </div>
    </div>
   </div>
 </section>;
}

export function ServiceFilmCards(){
 return <section className={styles.prelude} aria-label="Creative and engineering approach">
   <article className={styles.designCard}><span className={styles.kicker}>01 / DESIGN & MOTION</span><h2>Make it memorable.</h2><p>Thoughtful interfaces, rich motion and digital worlds that feel distinctive.</p></article>
   <article className={styles.engineeringCard}><span className={styles.kicker}>02 / PRODUCT ENGINEERING</span><h2>Make it useful.</h2><p>Websites, applications and custom software designed around real people.</p></article>
 </section>;
}
