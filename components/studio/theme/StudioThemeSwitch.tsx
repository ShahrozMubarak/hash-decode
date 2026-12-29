'use client';
import {useEffect,useRef,useState} from 'react';
import {flushSync} from 'react-dom';
import {LiquidGlassSwitch} from './LiquidGlassSwitch';
import {computeInkMaskGeometry, INK_TRANSITION_DURATION_MS, type InkOrigin, type ThemeMode} from './inkTransition';

const key='hashdecode-public-theme';
type Transition = {ready:Promise<void>;finished:Promise<void>;skipTransition:()=>void};
type ViewDocument = Document & {startViewTransition?:(update:()=>void)=>Transition};

/** CookAlong's deterministic ink lobes and droplets, mapped to a native
 * screenshot reveal. A noisy contour keeps the original liquid frontier while
 * the snapshots keep real text, video and canvas instead of cloned DOM. */
export function inkClip(progress:number, origin:InkOrigin,w:number,h:number){
 const geometry=computeInkMaskGeometry(progress,origin,w,h);
 const outline=(cx:number,cy:number,rx:number,ry:number,rotation=0,rough=0,count=64)=>{
  const pts=Array.from({length:count},(_,i)=>{
   const a=i*2*Math.PI/count, r=1+rough*(.65*Math.sin(7*a)+.35*Math.cos(13*a));
   const x=Math.cos(a)*rx*r,y=Math.sin(a)*ry*r,angle=rotation*Math.PI/180;
   return `${(cx+x*Math.cos(angle)-y*Math.sin(angle)).toFixed(1)} ${(cy+x*Math.sin(angle)+y*Math.cos(angle)).toFixed(1)}`;
  });
  return 'M'+pts.join('L')+'Z';
 };
 const p=outline(origin.x,origin.y,geometry.coreRadius,geometry.coreRadius,0,.095*Math.sin(progress*Math.PI));
 return `path("${p+geometry.lobes.map(v=>outline(v.cx,v.cy,v.rx,v.ry,v.rotationDeg,.074,24)).join('')+geometry.droplets.map(v=>outline(v.cx,v.cy,v.rx,v.ry,v.rotationDeg,.06,12)).join('')}")`;
}

export default function StudioThemeSwitch(){
 const [theme,setTheme]=useState<ThemeMode>('light');
 const active=useRef<Transition|null>(null), removeTap=useRef<(()=>void)|null>(null), busy=useRef(false), mounted=useRef(false), requested=useRef<ThemeMode>('light');
 const root=()=>document.documentElement;
 function apply(value:ThemeMode,persist=false){
  requested.current=value;
  root().dataset.hdTheme=value;
  setTheme(value);
  if(persist)try{localStorage.setItem(key,value)}catch{}
 }
 useEffect(()=>{
  mounted.current=true;
  const system=matchMedia('(prefers-color-scheme: dark)');
  const sync=()=>{let value:string|null=null;try{value=localStorage.getItem(key)}catch{};apply(value==='dark'||value==='light'?value:system.matches?'dark':'light')};
  sync();system.addEventListener('change',sync);
  return()=>{mounted.current=false;system.removeEventListener('change',sync);active.current?.skipTransition();removeTap.current?.();delete root().dataset.hdInk;delete root().dataset.hdTheme;};
 },[]);
 function toggle(origin:InkOrigin){
  const target=requested.current==='dark'?'light':'dark';
  if(busy.current){
   // Respect the latest rapid tap, cancel only our own snapshot transition.
   active.current?.skipTransition();active.current=null;busy.current=false;removeTap.current?.();
   delete root().dataset.hdInk;apply(target,true);return;
  }
  const doc=document as ViewDocument;
  if(!doc.startViewTransition||matchMedia('(prefers-reduced-motion: reduce)').matches||root().dataset.motion==='off'){
   apply(target,true);return;
  }
  busy.current=true;requested.current=target;
  root().dataset.hdInk='active';
  try{
   const w=innerWidth,h=innerHeight;
   const transition=doc.startViewTransition!(()=>flushSync(()=>{if(mounted.current&&active.current===transition)apply(target,true)}));
   active.current=transition;
   // Chromium retargets pointer input to HTML while its native snapshot is
   // active. Accept only an explicit second tap inside the live switch's rect.
   const onSnapshotTap=(event:MouseEvent)=>{
    if(!busy.current||event.target!==root())return;
    const button=document.querySelector<HTMLButtonElement>('[data-hd-theme-switch]');
    const r=button?.getBoundingClientRect();
    if(!r||event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)return;
    event.preventDefault();event.stopPropagation();button?.focus({preventScroll:true});toggle(origin);
   };
   document.addEventListener('click',onSnapshotTap,true);
   removeTap.current=()=>{document.removeEventListener('click',onSnapshotTap,true);removeTap.current=null};
   transition.ready.then(()=>{
    if(!mounted.current||active.current!==transition)return;
    const frames=Array.from({length:41},(_,i)=>({clipPath:inkClip(i/40,origin,w,h)}));
    root().animate(frames,{duration:INK_TRANSITION_DURATION_MS,easing:'linear',fill:'forwards',pseudoElement:'::view-transition-new(root)'});
   }).catch(()=>{});
   transition.finished.catch(()=>{}).finally(()=>{
    if(active.current!==transition)return;
    active.current=null;busy.current=false;removeTap.current?.();
    delete root().dataset.hdInk;
   });
  }catch{busy.current=false;removeTap.current?.();delete root().dataset.hdInk;apply(target,true)}
 }
 return <LiquidGlassSwitch theme={theme} onToggle={toggle} size="compact"/>;
}
