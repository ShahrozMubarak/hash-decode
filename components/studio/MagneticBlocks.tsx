'use client';
import { useEffect,useRef,useState } from 'react';
import { readEconomyMotionAllowed,readPerformanceTier,watchPerformanceTier } from '@/lib/performance-tier';
import { PIECES,GLYPHS,makeBodies,stepBlocks,clamp,floatingTarget,hoverTarget } from './magnetic-blocks-physics';
import {makeGlyphGeometry} from './magnetic-glyphs';
import styles from './MagneticBlocks.module.css';
type ThreeMod=typeof import('three');
const COLORS=['#edf2f7','#3569db','#ff6452'] as const;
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
   scene.add(new T.HemisphereLight(0xf3f7fc,0x8297b5,2.0));
   const key=new T.DirectionalLight(0xffffff,2.3);key.position.set(4,6,7);scene.add(key);
   const rim=new T.DirectionalLight(0xc2daf8,1.5);rim.position.set(-6,-3,4);scene.add(rim);
   const warm=new T.PointLight(0xff6452,1.8,13);warm.position.set(2.4,-2,3.6);scene.add(warm);
   const geoms=GLYPHS.map(g=>makeGlyphGeometry(T,g)),mats=COLORS.map((color,i)=>new T.MeshStandardMaterial({color,roughness:.3,metalness:i===1?.18:.12}));
   const bodies=makeBodies(),meshes=PIECES.map(([, ,kind,col,,size],i)=>{const m=new T.Mesh(geoms[kind],mats[col]);m.scale.setScalar(size);m.position.set(bodies[i].x,bodies[i].y,bodies[i].z);scene.add(m);return m;});
   let visW=4.6,visH=2.6,bx=4,by=2.1,last=0,acc=0,raf=0,time=0,scrollPulse=0,scrollTarget=0,prevScroll=window.scrollY,spreadX=1,hoverSpread=0,scattered=false;
   const ptr={on:false,x:0,y:0,vx:0,vy:0,sx:0,sy:0,lock:'' as ''|'h'|'v',touch:false};
   const wake=()=>{if(!raf&&!disposed&&visible&&!document.hidden){last=0;raf=requestAnimationFrame(render);}};
   const render=(now:number)=>{
    raf=0;if(disposed||!visible||document.hidden)return;
    acc+=Math.min(.05,last?(now-last)/1000:1/60);last=now;
    while(acc>=1/60){
     time+=1/60;scrollPulse+=(scrollTarget-scrollPulse)*.12;scrollTarget*=.93;hoverSpread+=((ptr.on?1:0)-hoverSpread)*.075;
     bodies.forEach((b,i)=>{const pose=floatingTarget(i,time,scrollPulse,spreadX);
      if(!scattered){const target=hoverTarget(pose.x,pose.y,visW,visH,hoverSpread);b.tx=target.x;b.ty=target.y;}b.tz=pose.z;b.trx=pose.rx;b.try=pose.ry;b.trz=pose.rz;});
     stepBlocks(bodies,ptr,bx,by,1/60);acc-=1/60;
    }
    bodies.forEach((b,i)=>{meshes[i].position.set(b.x,b.y,b.z);meshes[i].rotation.set(b.rx,b.ry,b.rz);});
    renderer.render(scene,cam);raf=requestAnimationFrame(render);
   };
   const resize=()=>{
    const w=Math.max(1,tray.clientWidth),h=Math.max(1,tray.clientHeight),asp=w/h;
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,matchMedia('(pointer:coarse)').matches||innerWidth<768?1.25:1.5));
    renderer.setSize(w,h,false);cam.aspect=asp;cam.position.z=Math.max(7.7,6.5/(2*tanH*asp));cam.updateProjectionMatrix();
    visH=cam.position.z*tanH;visW=visH*asp;bx=Math.max(2.6,visW+1.15);by=Math.max(1.9,visH+1.05);spreadX=Math.min(1,Math.max(.66,(visW-.75)/4.0));wake();
   };
   const toWorld=(e:PointerEvent)=>{const r=tray.getBoundingClientRect();return [((e.clientX-r.left)/Math.max(1,r.width)*2-1)*visW,-((e.clientY-r.top)/Math.max(1,r.height)*2-1)*visH];};
   const down=(e:PointerEvent)=>{const [x,y]=toWorld(e);ptr.sx=e.clientX;ptr.sy=e.clientY;ptr.touch=e.pointerType==='touch';ptr.lock=ptr.touch?'':'h';ptr.x=x;ptr.y=y;ptr.on=!ptr.touch;if(ptr.on)wake();};
   const move=(e:PointerEvent)=>{
    if(e.pointerType==='touch'){if(!ptr.touch)return;const dx=Math.abs(e.clientX-ptr.sx),dy=Math.abs(e.clientY-ptr.sy);if(!ptr.lock){if(dy>6&&dy>=dx){ptr.lock='v';return;}if(dx>8){ptr.lock='h';ptr.on=true;}else return;}if(ptr.lock==='v')return;}else ptr.on=true;
    const [x,y]=toWorld(e);ptr.vx=clamp((x-ptr.x)*10,4);ptr.vy=e.pointerType==='touch'?0:clamp((y-ptr.y)*10,4);ptr.x=x;ptr.y=y;wake();
   };
   const end=()=>{ptr.on=false;ptr.vx=ptr.vy=0;ptr.lock='';ptr.touch=false;wake();};
   const onVis=()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;}else if(visible)wake();};
   const lost=(e:Event)=>{e.preventDefault();stop();};
   actions.current={
    scatter:()=>{scattered=true;bodies.forEach((b,i)=>{const a=i/bodies.length*Math.PI*2+.35;b.tx=Math.cos(a)*bx*.78;b.ty=Math.sin(a)*by*.78;b.vx+=Math.cos(a)*4.5;b.vy+=Math.sin(a)*4.5;b.avz+=(i%2?1:-1)*4;});wake();},
    reassemble:()=>{scattered=false;bodies.forEach((b,i)=>{b.tx=PIECES[i][0];b.ty=PIECES[i][1];b.trz=PIECES[i][4];});wake();},
   };
   const ro=new ResizeObserver(resize);ro.observe(tray);
   tray.addEventListener('pointerdown',down,{passive:true});tray.addEventListener('pointermove',move,{passive:true});
   for(const e of ['pointerup','pointerleave','pointercancel'])tray.addEventListener(e,end);
   const scroll=()=>{const y=window.scrollY;scrollTarget=clamp(scrollTarget+(y-prevScroll)*.011,2.2);prevScroll=y;if(visible)wake();};
   window.addEventListener('scroll',scroll,{passive:true});
   document.addEventListener('visibilitychange',onVis);canvas.addEventListener('webglcontextlost',lost);
   cleanup=()=>{cancelAnimationFrame(raf);raf=0;actions.current=null;ro.disconnect();tray.removeEventListener('pointerdown',down);tray.removeEventListener('pointermove',move);
    for(const e of ['pointerup','pointerleave','pointercancel'])tray.removeEventListener(e,end);
    window.removeEventListener('scroll',scroll);document.removeEventListener('visibilitychange',onVis);canvas.removeEventListener('webglcontextlost',lost);
    geoms.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());renderer.dispose();canvas.remove();};
   wakeScene=wake;resize();setReady(true);
  };
  const observer=new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??false;if(visible){if(cleanup)wakeScene?.();else void boot();}},{threshold:.05});
  observer.observe(tray);const unwatch=watchPerformanceTier(()=>{if(!allowed())stop();else if(visible)void boot();});
  return()=>{disposed=true;observer.disconnect();unwatch();cleanup?.();};
 },[]);
 return <section ref={trayRef} className={styles.tray} aria-label="HashDecode floating coding symbols" data-ready={ready}>
  {!ready&&<svg className={styles.fallback} viewBox="-4.2 -2.35 8.4 4.7" aria-hidden="true">
    {PIECES.map(([x,y,kind,col,rz,size],i)=><text key={i} x={0} y={0}
      transform={`translate(${x} ${-y}) rotate(${-rz*180/Math.PI})`}
      fill={COLORS[col]} fontSize={size} fontWeight="800" fontFamily="ui-monospace,monospace"
      textAnchor="middle" dominantBaseline="central">{GLYPHS[kind]}</text>)}
  </svg>}
  <div ref={stageRef} className={styles.stage} aria-hidden="true"/>
  {ready&&<div className={styles.controls}><button type="button" onClick={()=>actions.current?.scatter()}>Scatter symbols</button><button type="button" onClick={()=>actions.current?.reassemble()}>Reassemble symbols</button></div>}
 </section>;
}
