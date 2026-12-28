'use client';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import styles from './LandingWelcomeMedia.module.css';

/** First-visit, lazy welcome film and deliberately opt-in ambient audio. */
export default function LandingWelcomeMedia(){
 const audio=useRef<HTMLAudioElement>(null),enabled=useRef(false),interacted=useRef(false),soundButton=useRef<HTMLButtonElement>(null);
 const [welcome,setWelcome]=useState(false),[sound,setSound]=useState(false),[mounted,setMounted]=useState(false);
 useEffect(()=>{queueMicrotask(()=>setMounted(true));},[]);
 useEffect(()=>{
  const motion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData=(navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData;
  let shown=false;try{shown=sessionStorage.getItem('hd-welcome-shown')==='1';}catch{shown=true;}
  if(motion||saveData||shown||document.documentElement.dataset.motion==='off'||document.readyState==='complete')return;
  // Only show once the actual page is still loading 1.4 seconds after navigation.
  let limit:number|undefined;
  const dismiss=()=>{setWelcome(false);clearTimeout(delay);if(limit!==undefined)clearTimeout(limit);};
  const delay=window.setTimeout(()=>{
   if(document.readyState==='complete')return;
   try{sessionStorage.setItem('hd-welcome-shown','1');}catch{}
   setWelcome(true);
   limit=window.setTimeout(()=>setWelcome(false),5800);
  },Math.max(0,1400-performance.now()));
  window.addEventListener('load',dismiss,{once:true});
  return()=>{window.removeEventListener('load',dismiss);clearTimeout(delay);if(limit!==undefined)clearTimeout(limit);};
 },[]);
 useEffect(()=>{
  const player=audio.current;if(!player)return;
  player.volume=.25;
  const sync=(event?:Event)=>{
   if(event&&event.type!=='visibilitychange'&&!(event.target instanceof HTMLVideoElement))return;
   const film=[...document.querySelectorAll('video')].some(v=>!v.muted&&!v.paused&&!v.ended&&v.volume>0);
   if(!enabled.current||film||document.hidden){player.pause();return;}
   void player.play().catch(()=>{enabled.current=false;setSound(false);});
  };
  const first=(event:MouseEvent)=>{
   if(interacted.current||!event.isTrusted||event.target instanceof Node&&soundButton.current?.contains(event.target))return;
   interacted.current=true;enabled.current=true;setSound(true);sync();document.removeEventListener('click',first,true);
  };
  document.addEventListener('click',first,true);
  for(const name of ['play','pause','ended','volumechange','visibilitychange'])document.addEventListener(name,sync,true);
  return()=>{document.removeEventListener('click',first,true);for(const name of ['play','pause','ended','volumechange','visibilitychange'])document.removeEventListener(name,sync,true);player.pause();};
 },[mounted]);
 function toggleSound(){
  const player=audio.current;if(!player)return;
  interacted.current=true;enabled.current=!enabled.current;setSound(enabled.current);
  if(!enabled.current){player.pause();return;}
  if([...document.querySelectorAll('video')].some(v=>!v.muted&&!v.paused&&!v.ended&&v.volume>0))return;
  void player.play().catch(()=>{enabled.current=false;setSound(false);});
 }
 return mounted?createPortal(<>
  {welcome&&<div className={styles.welcome} role="region" aria-label="Welcome to Hash Decode">
   <video className={styles.film} src="/films/welcome/welcome.mp4" autoPlay muted playsInline preload="none" aria-label="Welcome to Hash Decode animation" onEnded={()=>setWelcome(false)} onError={()=>setWelcome(false)}/>
   <button className={styles.skip} type="button" onClick={()=>setWelcome(false)}>Skip intro</button>
  </div>}
  <audio ref={audio} src="/films/welcome/studio-groove.m4a" loop preload="none" aria-hidden="true"/>
  <button ref={soundButton} className={styles.sound} type="button" onClick={toggleSound} aria-pressed={sound} aria-label={sound?'Pause background music':'Play background music'}><span aria-hidden="true">♪</span>{sound?'Sound on':'Sound off'}</button>
 </>,document.body):null;
}
