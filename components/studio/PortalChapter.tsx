'use client';
import {useEffect,useRef,useState} from 'react';
import {readPerformanceTier,readLightMotionAllowed,portalMotionMode,watchPerformanceTier} from '@/lib/performance-tier';
import {newPortalClock,pausePortalClock,advancePortalClock} from '@/lib/portal-playback';
import styles from './PortalChapter.module.css';
const clamp=(n:number)=>Math.min(1,Math.max(0,n));
const smooth=(a:number,b:number,t:number)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x);};
const phases=['Enter','Beyond the frame','Inside the code','Return'];
/** A short original, non-musical interface sound; never launches before a real user gesture. */
type QuietCue='tap'|'sweep'|'zoom'|'arrival';
function sound(ctx:AudioContext,kind:QuietCue){
 const duration=kind==='tap'?.085:kind==='arrival'?.17:kind==='zoom'?.22:.26, count=Math.ceil(ctx.sampleRate*duration), buffer=ctx.createBuffer(1,count,ctx.sampleRate),samples=buffer.getChannelData(0);
 let seed=7291;for(let i=0;i<count;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;samples[i]=((seed>>>0)/2147483648-1)*.68;}
 const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),now=ctx.currentTime;
 source.buffer=buffer;filter.type='lowpass';filter.Q.value=.5;filter.frequency.setValueAtTime(kind==='tap'?1900:kind==='arrival'?1100:kind==='zoom'?320:480,now);filter.frequency.exponentialRampToValueAtTime(kind==='tap'?600:kind==='arrival'?380:kind==='zoom'?1050:1450,now+duration*.75);
 gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(kind==='tap'||kind==='arrival'?.10:.14,now+.015);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
 source.connect(filter).connect(gain).connect(ctx.destination);source.start();source.stop(now+duration);source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};
}
function useQuietEffects(){
 const [muted,setMuted]=useState(false);const preference=useRef(false), audio=useRef<AudioContext|null>(null),last=useRef(0);
 useEffect(()=>{
  try{preference.current=localStorage.getItem('hd-interface-sound')==='off';setMuted(preference.current);}catch{}
  const motion=matchMedia('(prefers-reduced-motion: reduce)');const network=(navigator as Navigator&{connection?:{saveData?:boolean}}).connection;
  const allowed=()=>!preference.current&&!motion.matches&&!network?.saveData&&!document.hidden&&readPerformanceTier()==='full'&&document.documentElement.dataset.motion!=='off';
  function cue(kind:QuietCue){const ctx=audio.current;if(!allowed()||!ctx||ctx.state!=='running'||performance.now()-last.current<(kind==='tap'?140:850))return false;last.current=performance.now();sound(ctx,kind);return true;}
  function activate(e:Event){
   if(!e.isTrusted||!allowed())return;
   const target=e.target instanceof Element?e.target:null;
   if(target?.closest('[data-studio-sound-toggle],form,[aria-label="Hash Decode services film"]'))return;
   if(e instanceof KeyboardEvent&&!['Enter',' '].includes(e.key))return;
   if(!audio.current){try{const Ctor=window.AudioContext||(window as Window&{webkitAudioContext?:typeof AudioContext}).webkitAudioContext;if(Ctor)audio.current=new Ctor();}catch{return;}}
   const ctx=audio.current;if(!ctx)return;
   const meaningful=Boolean(target?.closest('a,button,[role="button"]'));
   if(ctx.state==='suspended')void ctx.resume().then(()=>{if(meaningful)cue('tap');}).catch(()=>{});else if(meaningful)cue('tap');
  }
  const phase=()=>cue('sweep');const visibility=()=>{if(document.hidden&&audio.current?.state==='running')void audio.current.suspend().catch(()=>{});};
  // One cue per actual visible section entry, only after a trusted gesture
  // has already armed the same audio context. No tick/scroll-event sounds.
  const sections=new Map<Element,QuietCue>();
  const expansion=document.querySelector('[data-image-expansion] figure'),work=document.querySelector('#work .hd-section-header');
  if(expansion)sections.set(expansion,'zoom');if(work)sections.set(work,'arrival');
  const viewObserver=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{
   for(const entry of entries){const kind=sections.get(entry.target);if(kind&&entry.isIntersecting&&entry.intersectionRatio>=.35&&cue(kind))viewObserver?.unobserve(entry.target);}
  },{threshold:[0,.35]});
  for(const el of sections.keys())viewObserver?.observe(el);
  document.addEventListener('pointerup',activate,{passive:true});document.addEventListener('keydown',activate);document.addEventListener('visibilitychange',visibility);window.addEventListener('hd:portal-cue',phase);
  return()=>{viewObserver?.disconnect();document.removeEventListener('pointerup',activate);document.removeEventListener('keydown',activate);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('hd:portal-cue',phase);if(audio.current){void audio.current.close().catch(()=>{});audio.current=null;}};
 },[]);
 function toggle(event:MouseEvent){const next=!preference.current;preference.current=next;setMuted(next);try{localStorage.setItem('hd-interface-sound',next?'off':'on');}catch{}if(next&&audio.current?.state==='running')void audio.current.suspend().catch(()=>{});
  // Explicitly enabling effects is itself a real user gesture, not an
  // autoplay bypass. If native policy refuses resume, remain silent.
  if(!next&&event.isTrusted&&!document.hidden&&readPerformanceTier()==='full'&&document.documentElement.dataset.motion!=='off'){
   try{if(!audio.current){const Ctor=window.AudioContext||(window as Window&{webkitAudioContext?:typeof AudioContext}).webkitAudioContext;if(Ctor)audio.current=new Ctor();}if(audio.current?.state==='suspended')void audio.current.resume().catch(()=>{});}catch{}
  }
 }
 return {muted,toggle};
}
export default function PortalChapter(){
 const chapter=useRef<HTMLElement>(null),stage=useRef<HTMLDivElement>(null),caption=useRef<HTMLDivElement>(null),dots=useRef<HTMLDivElement>(null);
 const {muted,toggle}=useQuietEffects();
 useEffect(()=>{
  const section=chapter.current,surface=stage.current;if(!section||!surface)return;
  const narrow=matchMedia('(max-width:849px)');let active=false,alive=true,frame=0,oldPhase=-1;
  let clock=newPortalClock(),lastVisual=-Infinity;
  let tier=readPerformanceTier(),policy=portalMotionMode({tier,allowed:readLightMotionAllowed(),narrow:narrow.matches});
  const staticMode=()=>policy==='static'||document.documentElement.dataset.motion==='off';
  function pause(){if(frame)cancelAnimationFrame(frame);frame=0;pausePortalClock(clock);}
  function request(){if(alive&&active&&!document.hidden&&!frame)frame=requestAnimationFrame(update);}
  function paint(p:number,isStatic:boolean){
   const world=smooth(.27,.46,p)*(1-smooth(.77,.93,p));const open=smooth(.01,.18,p),returning=smooth(.73,.87,p);
   const portalScale=.36+1.03*open+3.5*smooth(.20,.35,p)*(1-smooth(.37,.50,p));
   surface!.style.setProperty('--world',String(world));surface!.style.setProperty('--portal-scale',String(p>.73?.18+returning:portalScale));
   surface!.style.setProperty('--portal-opacity',String((1-smooth(.34,.48,p))*(.46+.54*open)+returning*(1-smooth(.93,1,p))));
   surface!.style.setProperty('--frame-scale',String(.58+.96*smooth(.12,.32,p)));surface!.style.setProperty('--frame-opacity',String(1-smooth(.25,.43,p)));
   surface!.style.setProperty('--depth',String(smooth(.38,.73,p)));surface!.dataset.progress=p.toFixed(3);
   const phase=p<.26?0:p<.43?1:p<.75?2:3;
   if(phase!==oldPhase){const previous=oldPhase;oldPhase=phase;if(caption.current)caption.current.textContent=isStatic?'Inside the code':phases[phase];Array.from(dots.current?.children??[]).forEach((n,i)=>(n as HTMLElement).dataset.current=String(i===phase));if(!isStatic&&previous>=0)window.dispatchEvent(new Event('hd:portal-cue'));}
  }
  function mode(){
   tier=readPerformanceTier();policy=portalMotionMode({tier,allowed:readLightMotionAllowed(),narrow:narrow.matches});
   const next=staticMode()?'static':'auto';
   if(section!.dataset.mode!==next){
    pause();section!.dataset.mode=next;surface!.dataset.mode=next;oldPhase=-1;clock=newPortalClock();lastVisual=-Infinity;
    if(next==='static')paint(.5,true);
    else paint(0,false);
   }
   request();
  }
  function update(now:number){
   frame=0;if(!active||document.hidden)return;
   const isStatic=staticMode();
   const p=isStatic?.5:advancePortalClock(clock,now,true);
   // Keep one small frame clock, but cap decorative work at ~30 fps, ~15 fps in hardware economy;
   // elapsed-time progress remains independent of the render cadence.
   if(!isStatic&&p<1&&now-lastVisual<(tier==='economy'?65:32)){request();return;}
   lastVisual=now;paint(p,isStatic);
   if(isStatic){pausePortalClock(clock);return;}
   if(p<1)request();
  }
  // One journey per visit; pause when less than a third is visible, resume
  // the remaining time on return.
  const viewThreshold=.35;
  const observer=new IntersectionObserver(entries=>{
   const entry=entries[0];active=Boolean(entry?.isIntersecting&&entry.intersectionRatio>=viewThreshold);
   if(active)request();
   else pause();
  },{threshold:[0,viewThreshold]});observer.observe(surface);
  const resize=new ResizeObserver(request);resize.observe(surface);
  const visibility=()=>{if(document.hidden)pause();else request();};
  mode();const stopTier=watchPerformanceTier(mode);narrow.addEventListener('change',mode);document.addEventListener('visibilitychange',visibility);
  return()=>{alive=false;observer.disconnect();resize.disconnect();stopTier();pause();document.removeEventListener('visibilitychange',visibility);narrow.removeEventListener('change',mode);};
 },[]);
 return <section ref={chapter} className={styles.chapter} data-mode="static" aria-label="A journey into the coding world"><div ref={stage} className={styles.stage} data-portal-chapter="true" data-mode="static"><div aria-hidden="true" className={styles.backdrop}/><div aria-hidden="true" className={styles.editorial}/><div aria-hidden="true" className={styles.world}><div className={styles.floor}/><div className={`${styles.codePlane} ${styles.left}`}><b>interface Studio</b><span>{'{ design: true,'}</span><span>{'  build: async () => {'}</span><i>{'    await create();'}</i><span>{'  }'}</span><span>{'}'}</span></div><div className={`${styles.codePlane} ${styles.right}`}><b>{'export function'}</b><span>{'render(world) {'}</span><span>{'  return composable'}</span><i>{'    .connect()'}</i><span>{'    .create();'}</span><span>{'}'}</span></div></div><div aria-hidden="true" className={styles.portal}/><div aria-hidden="true" className={styles.caption} ref={caption}>{phases[0]}</div><div aria-hidden="true" className={styles.progress} ref={dots}>{phases.map(p=><span key={p}/>)}</div><button data-studio-sound-toggle className={styles.soundToggle} type="button" aria-pressed={!muted} onClick={e=>toggle(e.nativeEvent)}>{muted?'Effects sound off':'Effects sound on'}</button></div></section>;
}
