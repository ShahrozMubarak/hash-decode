'use client';
import {useEffect,useRef} from 'react';
import styles from './HeroAmbientField.module.css';
import {readPerformanceTier,watchPerformanceTier} from '@/lib/performance-tier';
import {scratchSegment,SCRATCH_POOL_SIZE,SCRATCH_FADE_MS} from '@/lib/hero-scratch';

/** Short scratches stay where the pointer passed and fade; no follower,
 * no pointer capture, no RAF loop, and no per-event node creation. */
export default function HeroAmbientField(){
 const ref=useRef<HTMLDivElement>(null),anchor=useRef<HTMLSpanElement>(null),glow=useRef<HTMLSpanElement>(null),scratch=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const field=ref.current,hero=field?.parentElement,spot=anchor.current,light=glow.current,layer=scratch.current;
  if(!field||!hero||!spot||!light||!layer||typeof light.animate!=="function")return;
  const marks=Array.from(layer.querySelectorAll<HTMLSpanElement>("[data-hero-scratch]"));
  const animations:(Animation|null)[]=marks.map(()=>null);
  const fine=matchMedia("(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)");
  let full=readPerformanceTier()==="full",pulse:Animation|null=null,next=0,last=-Infinity;
  let previous:{x:number;y:number}|null=null;
  let press:{id:number;x:number;y:number}|null=null;
  const allowed=()=>full&&!document.hidden&&document.documentElement.dataset.motion!=="off"&&!matchMedia("(prefers-reduced-motion:reduce)").matches;
  const blank=(target:EventTarget|null)=>target===hero||(target instanceof Element&&target.parentElement===hero&&target.matches(".hero-centered-column"));
  const clear=()=>{pulse?.cancel();pulse=null;press=null;previous=null;last=-Infinity;for(let i=0;i<animations.length;i++){animations[i]?.cancel();animations[i]=null;}};
  const tap=(e:PointerEvent)=>{
   if(!e.isTrusted||!allowed()||!blank(e.target))return;
   const rect=hero.getBoundingClientRect(),x=Math.min(rect.width,Math.max(0,e.clientX-rect.left)),y=Math.min(rect.height,Math.max(0,e.clientY-rect.top));
   spot.style.transform="translate3d("+x.toFixed(1)+"px,"+y.toFixed(1)+"px,0)";
   pulse?.cancel();pulse=light.animate([{transform:"translate(-50%,-50%) scale(.72)",opacity:0},{transform:"translate(-50%,-50%) scale(1)",opacity:.48,offset:.30},{transform:"translate(-50%,-50%) scale(1.42)",opacity:0}],{duration:800,easing:"cubic-bezier(.2,.72,.25,1)",fill:"none"});
  };
  const move=(e:PointerEvent)=>{
   if(!blank(e.target)){clear();return;}
   if(!e.isTrusted||e.pointerType!=="mouse"||!fine.matches||e.buttons!==0||!allowed()){previous=null;return;}
   const now=performance.now(),current={x:e.clientX,y:e.clientY};
   if(!previous){previous=current;last=now;return;}
   const distance=Math.hypot(current.x-previous.x,current.y-previous.y);
   if(distance>80){previous=current;last=now;return;}
   const segment=scratchSegment(previous,current,now-last);if(!segment)return;
   // Do not join two blank points across a control, card or 3D hit surface.
   const midX=(segment.x+current.x)/2,midY=(segment.y+current.y)/2;
   previous=current;last=now;
   if(!blank(document.elementFromPoint(midX,midY)))return;
   const rect=hero.getBoundingClientRect(),index=next++%marks.length,mark=marks[index];
   if(!mark)return;
   animations[index]?.cancel();
   mark.style.width=segment.length.toFixed(1)+"px";
   mark.style.transform="translate3d("+(segment.x-rect.left).toFixed(1)+"px,"+(segment.y-rect.top).toFixed(1)+"px,0) rotate("+segment.angle.toFixed(1)+"deg)";
   animations[index]=mark.animate([{opacity:.62},{opacity:.42,offset:.25},{opacity:0}],{duration:SCRATCH_FADE_MS,easing:"ease-out",fill:"none"});
  };
  const down=(e:PointerEvent)=>{
   if(e.isTrusted&&e.isPrimary&&e.button===0&&blank(e.target)&&allowed())press={id:e.pointerId,x:e.clientX,y:e.clientY};
   else press=null;previous=null;
  };
  const up=(e:PointerEvent)=>{
   const p=press;press=null;previous=null;
   if(p&&p.id===e.pointerId&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<=8&&blank(e.target))tap(e);
  };
  const stop=watchPerformanceTier(()=>{full=readPerformanceTier()==="full";if(!allowed())clear();});
  hero.addEventListener("pointermove",move,{passive:true});hero.addEventListener("pointerdown",down,{passive:true});hero.addEventListener("pointerup",up,{passive:true});hero.addEventListener("pointercancel",clear);hero.addEventListener("pointerleave",clear);
  fine.addEventListener("change",clear);document.addEventListener("visibilitychange",clear);
  return()=>{stop();clear();hero.removeEventListener("pointermove",move);hero.removeEventListener("pointerdown",down);hero.removeEventListener("pointerup",up);hero.removeEventListener("pointercancel",clear);hero.removeEventListener("pointerleave",clear);fine.removeEventListener("change",clear);document.removeEventListener("visibilitychange",clear);};
 },[]);
 return <div ref={ref} className={styles.field} aria-hidden="true" data-hero-ambient><span className={styles.base}/><div ref={scratch} className={styles.scratches}>{Array.from({length:SCRATCH_POOL_SIZE},(_,index)=><span key={index} className={styles.scratch} data-hero-scratch/>)}</div><span ref={anchor} className={styles.anchor}><span ref={glow} className={styles.glow}/></span></div>;
}
