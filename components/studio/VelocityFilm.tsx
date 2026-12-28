'use client';
import {useEffect,useRef,useState} from 'react';
import {readPerformanceTier,watchPerformanceTier} from '@/lib/performance-tier';
import styles from './VelocityFilm.module.css';

const desktop='/films/velocity/hashdecode-velocity-1080p.mp4';
const mobile='/films/velocity/hashdecode-velocity-mobile.mp4';

export default function VelocityFilm(){
 const video=useRef<HTMLVideoElement>(null),frame=useRef<HTMLDivElement>(null);
 const seen=useRef(false),paused=useRef(false),manual=useRef(false);
 const [playing,setPlaying]=useState(false),[muted,setMuted]=useState(true);
 const load=(v:HTMLVideoElement)=>{
  if(!v.getAttribute('src'))v.src=matchMedia('(max-width:750px), (pointer:coarse)').matches||readPerformanceTier()==='economy'?mobile:desktop;
 };
 useEffect(()=>{
  const v=video.current,el=frame.current;if(!v||!el)return;
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const sync=()=>{
   if(!seen.current||document.hidden||paused.current||(!manual.current&&(reduced.matches||readPerformanceTier()==='economy'))){v.pause();return;}
   load(v);if(v.paused)void v.play().catch(()=>{});
  };
  const observer=new IntersectionObserver(entries=>{seen.current=!!entries[0]?.isIntersecting&&entries[0].intersectionRatio>=.25;sync();},{threshold:[0,.25]});
  observer.observe(el);document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);
  const unwatch=watchPerformanceTier(sync);
  return()=>{observer.disconnect();document.removeEventListener('visibilitychange',sync);reduced.removeEventListener('change',sync);unwatch();v.pause();};
 },[]);
 const toggle=()=>{
  const v=video.current;if(!v)return;
  if(!v.paused){paused.current=true;v.pause();return;}
  paused.current=false;manual.current=true;load(v);void v.play().catch(()=>{});
 };
 const sound=()=>{const v=video.current;if(!v)return;v.muted=!v.muted;setMuted(v.muted);};
 return <section className={styles.chapter} data-velocity-film aria-label="HashDecode Velocity studio reel">
   <div className={styles.introCard}>
    <div><span className={styles.kicker}>HASHDECODE / IN MOTION</span><h2>Ideas don't stand still.</h2></div>
    <p>A glimpse into our world of design, motion and digital engineering.</p>
   </div>
   <div className={styles.runway}>
    <div className={styles.stage}>
     <div className={styles.frame} ref={frame}>
      <video ref={video} width="1920" height="1080" poster="/films/velocity/poster.jpg" muted={muted} loop playsInline preload="none"
       aria-label="HashDecode Velocity, 20-second studio motion reel" onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onVolumeChange={e=>setMuted(e.currentTarget.muted)}/>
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
