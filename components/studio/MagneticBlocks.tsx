'use client';
import { useEffect,useRef,useState } from 'react';
import { readEconomyMotionAllowed,readPerformanceTier,watchPerformanceTier } from '@/lib/performance-tier';
import { PIECES,makeBodies,stepBlocks,clamp } from './magnetic-blocks-physics';
import styles from './MagneticBlocks.module.css';
type ThreeMod=typeof import('three');
const COLORS=['#edf2f7','#323846','#ff6452'] as const;
function roundRect(T:ThreeMod,w:number,h:number,r:number,hole=false){
 const s=hole?new T.Path():new T.Shape(),x=-w/2,y=-h/2;
 s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);
 s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
 s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);
 s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;
}
function makeGeoms(T:ThreeMod){
 const opt=(depth:number,b=.05)=>({depth,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:3,curveSegments:8});
 const cube=new T.ExtrudeGeometry(roundRect(T,.58,.58,.12) as InstanceType<ThreeMod['Shape']>,opt(.36,.07)).center();
 const brk=new T.Shape([new T.Vector2(-.22,.3),new T.Vector2(0,.3),new T.Vector2(.26,0),new T.Vector2(0,-.3),new T.Vector2(-.22,-.3),new T.Vector2(.04,0)]);
 const bracket=new T.ExtrudeGeometry(brk,opt(.26,.045)).center();
 const mod=roundRect(T,.68,.44,.14) as InstanceType<ThreeMod['Shape']>;
 mod.holes.push(roundRect(T,.32,.12,.055,true));
 return [cube,bracket,new T.ExtrudeGeometry(mod,opt(.22,.045)).center()];
}
export default function MagneticBlocks(){
 const trayRef=useRef<HTMLElement>(null),stageRef=useRef<HTMLDivElement>(null);
 const actions=useRef<{scatter:()=>void;reassemble:()=>void}|null>(null),[ready,setReady]=useState(false);
 useEffect(()=>{
  const tray=trayRef.current,stage=stageRef.current;if(!tray||!stage)return;
  let disposed=false,booting=false,visible=false,cleanup:(()=>void)|null=null,wakeScene:(()=>void)|null=null;
  const allowed=()=>readEconomyMotionAllowed()&&readPerformanceTier()==='full';
  const stop=()=>{cleanup?.();cleanup=null;wakeScene=null;setReady(false);};
  const boot=async()=>{
   if(booting||cleanup||disposed||!visible||!allowed())return;
   booting=true;let T:ThreeMod;
   try{T=await import('three');}catch{booting=false;return;}
   booting=false;if(disposed||!visible||!allowed()||cleanup)return;
   let renderer:InstanceType<ThreeMod['WebGLRenderer']>;
   try{renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'default'});}catch{return;}
   renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
   const canvas=renderer.domElement;stage.appendChild(canvas);
   const scene=new T.Scene(),cam=new T.PerspectiveCamera(36,16/9,.1,60),tanH=Math.tan(Math.PI/10);
   scene.add(new T.HemisphereLight(0xf3f7fc,0x161922,1.6));
   const key=new T.DirectionalLight(0xffffff,2.3);key.position.set(4,6,7);scene.add(key);
   const rim=new T.DirectionalLight(0xc2daf8,1.5);rim.position.set(-6,-3,4);scene.add(rim);
   const warm=new T.PointLight(0xff6452,1.8,13);warm.position.set(2.4,-2,3.6);scene.add(warm);
   const geoms=makeGeoms(T),mats=COLORS.map((color,i)=>new T.MeshStandardMaterial({color,roughness:.3,metalness:i===1?.47:.18}));
   const bodies=makeBodies(),meshes=PIECES.map(([, ,kind,col],i)=>{const m=new T.Mesh(geoms[kind],mats[col]);m.position.set(bodies[i].x,bodies[i].y,bodies[i].z);scene.add(m);return m;});
   let visW=4.6,visH=2.6,bx=4,by=2.1,last=0,acc=0,raf=0,quiet=0;
   const ptr={on:false,x:0,y:0,vx:0,vy:0,sx:0,sy:0,lock:'' as ''|'h'|'v',touch:false};
   const wake=()=>{quiet=0;if(!raf&&!disposed&&visible&&!document.hidden){last=0;raf=requestAnimationFrame(render);}};
   const render=(now:number)=>{
    raf=0;if(disposed||!visible||document.hidden)return;
    acc+=Math.min(.05,last?(now-last)/1000:1/60);last=now;
    while(acc>=1/60){const e=stepBlocks(bodies,ptr,bx,by,1/60);quiet=e<.001&&Math.hypot(ptr.vx,ptr.vy)<.001?quiet+1:0;acc-=1/60;}
    bodies.forEach((b,i)=>{meshes[i].position.set(b.x,b.y,b.z);meshes[i].rotation.set(b.rx,b.ry,b.rz);});
    renderer.render(scene,cam);if(quiet<30)raf=requestAnimationFrame(render);
   };
   const resize=()=>{
    const w=Math.max(1,tray.clientWidth),h=Math.max(1,tray.clientHeight),asp=w/h;
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,matchMedia('(pointer:coarse)').matches||innerWidth<768?1.25:1.5));
    renderer.setSize(w,h,false);cam.aspect=asp;cam.position.z=Math.max(7.6,6.5/(2*tanH*asp));cam.updateProjectionMatrix();
    visH=cam.position.z*tanH;visW=visH*asp;bx=Math.max(2.6,visW-.6);by=Math.max(1.9,visH-.65);wake();
   };
   const toWorld=(e:PointerEvent)=>{const r=tray.getBoundingClientRect();return [((e.clientX-r.left)/Math.max(1,r.width)*2-1)*visW,-((e.clientY-r.top)/Math.max(1,r.height)*2-1)*visH];};
   const down=(e:PointerEvent)=>{const [x,y]=toWorld(e);ptr.sx=e.clientX;ptr.sy=e.clientY;ptr.touch=e.pointerType==='touch';ptr.lock=ptr.touch?'':'h';ptr.x=x;ptr.y=y;ptr.on=!ptr.touch;if(ptr.on)wake();};
   const move=(e:PointerEvent)=>{
    if(e.pointerType==='touch'){if(!ptr.touch)return;const dx=Math.abs(e.clientX-ptr.sx),dy=Math.abs(e.clientY-ptr.sy);if(!ptr.lock){if(dy>6&&dy>=dx){ptr.lock='v';return;}if(dx>8){ptr.lock='h';ptr.on=true;}else return;}if(ptr.lock==='v')return;}else ptr.on=true;
    const [x,y]=toWorld(e);ptr.vx=clamp((x-ptr.x)*8,2.5);ptr.vy=e.pointerType==='touch'?0:clamp((y-ptr.y)*8,2.5);ptr.x=x;ptr.y=y;wake();
   };
   const end=()=>{ptr.on=false;ptr.vx=ptr.vy=0;ptr.lock='';ptr.touch=false;wake();};
   const onVis=()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;}else if(visible)wake();};
   const lost=(e:Event)=>{e.preventDefault();stop();};
   actions.current={
    scatter:()=>{bodies.forEach((b,i)=>{const a=i/bodies.length*Math.PI*2+.35;b.tx=Math.cos(a)*bx*.78;b.ty=Math.sin(a)*by*.78;b.vx+=Math.cos(a)*4.5;b.vy+=Math.sin(a)*4.5;b.avz+=(i%2?1:-1)*4;});wake();},
    reassemble:()=>{bodies.forEach((b,i)=>{b.tx=PIECES[i][0];b.ty=PIECES[i][1];b.trz=PIECES[i][4];});wake();},
   };
   const ro=new ResizeObserver(resize);ro.observe(tray);
   tray.addEventListener('pointerdown',down,{passive:true});tray.addEventListener('pointermove',move,{passive:true});
   for(const e of ['pointerup','pointerleave','pointercancel'])tray.addEventListener(e,end);
   document.addEventListener('visibilitychange',onVis);canvas.addEventListener('webglcontextlost',lost);
   cleanup=()=>{cancelAnimationFrame(raf);raf=0;actions.current=null;ro.disconnect();tray.removeEventListener('pointerdown',down);tray.removeEventListener('pointermove',move);
    for(const e of ['pointerup','pointerleave','pointercancel'])tray.removeEventListener(e,end);
    document.removeEventListener('visibilitychange',onVis);canvas.removeEventListener('webglcontextlost',lost);
    geoms.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());renderer.dispose();canvas.remove();};
   wakeScene=wake;resize();setReady(true);
  };
  const observer=new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??false;if(visible){if(cleanup)wakeScene?.();else void boot();}},{threshold:.05});
  observer.observe(tray);const unwatch=watchPerformanceTier(()=>{if(!allowed())stop();else if(visible)void boot();});
  return()=>{disposed=true;observer.disconnect();unwatch();cleanup?.();};
 },[]);
 return <section ref={trayRef} className={styles.tray} aria-label="HashDecode magnetic blocks" data-ready={ready}>
  {!ready&&<svg className={styles.fallback} viewBox="-3.4 -2.35 6.8 4.7" aria-hidden="true">
   <defs><linearGradient id="hd-block-shine" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".24"/><stop offset="1" stopColor="#000" stopOpacity=".26"/></linearGradient></defs>
   {PIECES.map(([x,y,kind,col,rz],i)=><g key={i} transform={`translate(${x} ${-y}) rotate(${-rz*180/Math.PI})`} fill={COLORS[col]} stroke="rgba(255,255,255,.2)" strokeWidth=".035">
    {kind===0?<rect x="-.29" y="-.29" width=".58" height=".58" rx=".12"/>:kind===1?<polygon points="-.22,-.3 0,-.3 .26,0 0,.3 -.22,.3 .04,0"/>:<path fillRule="evenodd" d="M-.2,-.22 H.2 Q.34,-.22 .34,-.08 V.08 Q.34,.22 .2,.22 H-.2 Q-.34,.22 -.34,.08 V-.08 Q-.34,-.22 -.2,-.22 Z M-.11,-.06 H.11 Q.16,-.06 .16,0 Q.16,.06 .11,.06 H-.11 Q-.16,.06 -.16,0 Q-.16,-.06 -.11,-.06 Z"/>}
   </g>)}
  </svg>}
  <div ref={stageRef} className={styles.stage} aria-hidden="true"/>
  {ready&&<div className={styles.controls}><button type="button" onClick={()=>actions.current?.scatter()}>Scatter blocks</button><button type="button" onClick={()=>actions.current?.reassemble()}>Reassemble mark</button></div>}
 </section>;
}
