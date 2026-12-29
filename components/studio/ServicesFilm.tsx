'use client';

import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import styles from './ServicesFilm.module.css';
import {readPerformanceTier,watchPerformanceTier} from '@/lib/performance-tier';
const SOURCE='/films/hashdecode-services-04-720p.mp4';
const POSTER='/films/hashdecode-services-04-poster.jpg';
const CAPTIONS='/films/hashdecode-services-04-en.vtt';
const constrained=()=>readPerformanceTier()==='economy';
const targetVolume=0.35;
function applyVolume(v:HTMLVideoElement){try{v.volume=targetVolume;}catch{/* iOS may use device volume */}}
function applyCaptions(v:HTMLVideoElement|null,enabled:boolean){const track=v?.textTracks[0];if(!track)return false;track.mode=enabled?'showing':'hidden';return true;}
/** Full-bleed V4. No native bar; the video itself is the accessible play surface.
 * Economy devices load only on explicit play. Sound follows real activation,
 * not a synthetic scroll event; platform autoplay denial falls back to mute. */
export default function ServicesFilm(){
 const video=useRef<HTMLVideoElement>(null),region=useRef<HTMLElement>(null);
 const [loaded,setLoaded]=useState(false),[muted,setMuted]=useState(true),[playing,setPlaying]=useState(false),[captions,setCaptions]=useState(false);
 const captionChoice=useRef(false);
 // Caption rendering is opt-in. Set the real track mode before paint, then
 // reapply the current preference if the browser loads the track later.
 useLayoutEffect(()=>{applyCaptions(video.current,captionChoice.current);},[]);
 // Responsive mobile reveal without capturing scroll or stretching the 16:9
 // source. Only update while near the viewport; reduced motion stays static.
 useEffect(()=>{
  const el=region.current;if(!el)return;
  const phone=matchMedia('(max-width:849px),(pointer:coarse)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
  let near=false,raf=0;
  const update=()=>{raf=0;if(!near||!phone.matches||reduced.matches||document.documentElement.dataset.motion==='off'){el.style.removeProperty('--service-reel-scale');return;}
   const rect=el.getBoundingClientRect();const h=Math.max(innerHeight,1);const progress=Math.max(0,Math.min(1,(h-rect.top)/(h*.52)));
   el.style.setProperty('--service-reel-scale',String(.78+.22*progress));};
  const request=()=>{if(!raf)raf=requestAnimationFrame(update);};
  const observer=new IntersectionObserver(entries=>{near=Boolean(entries[0]?.isIntersecting);request();},{rootMargin:'120px 0px'});
  observer.observe(el);window.addEventListener('scroll',request,{passive:true});window.addEventListener('resize',request,{passive:true});phone.addEventListener('change',request);reduced.addEventListener('change',request);
  return()=>{observer.disconnect();cancelAnimationFrame(raf);window.removeEventListener('scroll',request);window.removeEventListener('resize',request);phone.removeEventListener('change',request);reduced.removeEventListener('change',request);};
 },[]);

 const manual=useRef(false),autoPlaying=useRef(false),visible=useRef(false),userPaused=useRef(false),autoPausing=useRef(false);
 const activated=useRef(false),audioBlocked=useRef(false),soundPreference=useRef<'auto'|'mute'|'audible'>('auto');
 const applySound=(v:HTMLVideoElement,audible:boolean)=>{applyVolume(v);v.muted=!audible;setMuted(!audible);};
 const playAllowed=(v:HTMLVideoElement,audible:boolean)=>{
  applySound(v,audible);
  void v.play().catch(()=>{
   if(audible){audioBlocked.current=true;applySound(v,false);if(visible.current&&!document.hidden&&!userPaused.current)void v.play().catch(()=>{autoPlaying.current=false;});}
   else autoPlaying.current=false;
  });
 };
 const desiredSound=()=>activated.current&&!audioBlocked.current&&soundPreference.current!=='mute';
 useEffect(()=>{
  const el=region.current,v=video.current;if(!el||!v)return;
  applyVolume(v);
  const autoAllowed=()=>!constrained();
  let near=false;
  const pause=()=>{if(!v.paused){autoPausing.current=true;v.pause();}};
  const play=()=>{autoPlaying.current=true;playAllowed(v,desiredSound());};
  const sync=()=>{
   if(!visible.current||document.hidden){pause();return;}
   if(!autoAllowed()){if(!manual.current)pause();return;}
   if(!userPaused.current&&v.paused&&!v.ended&&v.getAttribute('src'))play();
  };
  const reevaluate=()=>{if(near&&autoAllowed())setLoaded(true);sync();};
  const loader=new IntersectionObserver(entries=>{near=Boolean(entries[0]?.isIntersecting);if(near&&autoAllowed())setLoaded(true);},{rootMargin:'180px 0px'});
  // Start as soon as a meaningful part of the film is in view, and make
  // the visible callback independently trigger deferred loading. No click
  // needed in full mode; playback remains subject to native autoplay policy.
  const viewThreshold=.25;
  const observer=new IntersectionObserver(entries=>{
   visible.current=Boolean(entries[0]?.isIntersecting&&entries[0].intersectionRatio>=viewThreshold);
   if(visible.current&&autoAllowed())setLoaded(true);
   sync();
  },{threshold:[0,viewThreshold]});
  loader.observe(el);observer.observe(v);
  const onPause=()=>{setPlaying(false);autoPausing.current=false;}; // Only the explicit playback toggle sets userPaused.
  const onPlay=()=>{setPlaying(true);if(!autoPlaying.current)manual.current=true;autoPlaying.current=false;userPaused.current=false;};
  const onEnded=()=>setPlaying(false);
  const onActivation=(event:Event)=>{
   if(!event.isTrusted||el.contains(event.target as Node))return;
   if(navigator.userActivation&&!navigator.userActivation.hasBeenActive)return;
   if(activated.current)return;
   activated.current=true;
   if(autoAllowed()&&visible.current&&!v.paused&&!document.hidden&&!userPaused.current&&desiredSound())playAllowed(v,true);
  };
  document.addEventListener('pointerup',onActivation,{passive:true});document.addEventListener('touchend',onActivation,{passive:true});document.addEventListener('keydown',onActivation);
  document.addEventListener('visibilitychange',sync);const stopPerformance=watchPerformanceTier(reevaluate);
  v.addEventListener('loadedmetadata',sync);v.addEventListener('pause',onPause);v.addEventListener('play',onPlay);v.addEventListener('ended',onEnded);
  return()=>{loader.disconnect();observer.disconnect();document.removeEventListener('visibilitychange',sync);document.removeEventListener('pointerup',onActivation);document.removeEventListener('touchend',onActivation);document.removeEventListener('keydown',onActivation);stopPerformance();v.removeEventListener('loadedmetadata',sync);v.removeEventListener('pause',onPause);v.removeEventListener('play',onPlay);v.removeEventListener('ended',onEnded);v.pause();};
 // Listener functions read only mutable playback preferences, not React state.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[]);
 useEffect(()=>{const v=video.current;if(!loaded||!v)return;if(!v.getAttribute('src'))v.src=SOURCE;if(!visible.current||userPaused.current||manual.current||document.hidden||constrained())return;autoPlaying.current=true;playAllowed(v,desiredSound());
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[loaded]);
 const togglePlayback=()=>{
  const v=video.current;if(!v)return;
  if(!v.paused){userPaused.current=true;v.pause();return;}
  manual.current=true;autoPlaying.current=false;userPaused.current=false;activated.current=true;audioBlocked.current=false;
  // Sole imperative source attachment; no React src change cancels the gesture.
  if(!v.getAttribute('src')){v.src=SOURCE;setLoaded(true);}
  if(v.ended)v.currentTime=0;
  playAllowed(v,desiredSound());
 };
 const toggleCaptions=()=>{const next=!captionChoice.current;if(applyCaptions(video.current,next)){captionChoice.current=next;setCaptions(next);}};
 const toggleSound=()=>{const v=video.current;if(!v)return;activated.current=true;audioBlocked.current=false;soundPreference.current=v.muted?'audible':'mute';applySound(v,v.muted);if(!v.paused&&soundPreference.current==='audible')playAllowed(v,true);};
 return <section ref={region} className={styles.section} aria-label="Hash Decode services film">
  <div className={styles.surface}>
   <video ref={video} className={styles.video} poster={POSTER} preload="none" width="1280" height="720" muted={muted} playsInline aria-label="Hash Decode services film, 30 seconds" aria-describedby="services-film-description" onVolumeChange={e=>setMuted(e.currentTarget.muted)}><track kind="captions" src={CAPTIONS} srcLang="en" label="English" onLoad={()=>{applyCaptions(video.current,captionChoice.current);}} /></video>
   <button className={styles.playSurface} type="button" onClick={togglePlayback} aria-label={playing?'Pause services film':'Play services film'}><span className={styles.focusLabel}>{playing?'Pause film':'Play film'}</span></button>
   {loaded&&<button className={styles.captionFocus} type="button" aria-label={captions?'Hide English captions':'Show English captions'} aria-pressed={captions} onClick={toggleCaptions}>{captions?'Hide captions':'Show captions'}</button>}
   {loaded&&<button className={styles.soundFocus} type="button" onClick={toggleSound} aria-label={muted?'Unmute services film':'Mute services film'}>{muted?'Unmute':'Mute'}</button>}
   <p className={styles.srOnly} id="services-film-description">An original 30-second film about building three fictional experiences around one speaker: a website with product color selection, a mobile bass control, and a rhythm game. The English narration asks: What can you build around one speaker? A website where you can try out different colors. An app that lets you turn up the bass from the couch. Or a game where every jump lands on the beat. At Hash Decode, we design and build all three. What do you have in mind? Tap or activate the film to play or pause. Playback starts muted until user activation permits sound. English captions and keyboard-accessible sound and caption toggles are available.</p>
  </div>
 </section>;
}
