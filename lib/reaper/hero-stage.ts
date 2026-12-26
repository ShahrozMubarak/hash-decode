import * as THREE from 'three';
import {readPerformanceTier,watchPerformanceTier} from '../performance-tier';
import {buildReaperRig} from './rig';
import {createEyeCanvasController} from './eyeCanvas';
import {createDriftSymbolsSystem} from './particles';
import {createHoloPanelsSystem} from './holoPanels';
import {createReaperVfxSystem} from './vfx';
import {createBlinkState,createGazeState,evalIdlePose,setGazeTarget,stepBlinkState,stepGazeState} from './life';
import {createEmoteState,playEmote,stepEmoteState,createNeutralEmoteOverride,type EmoteName} from './emotes';
import {createEmoteBlender,stepEmoteBlender} from './blending';
import {pickHeroReaction,heroFramingScale,isWideHeroEmote,heroFlightLift} from './hero-interaction';
import {createHeroIdleState,resetHeroIdleWait,stepHeroIdle} from './hero-idle';
import {allowHeroArrival,sampleHeroArrival} from './hero-arrival';

/** Native host for the original Reaper Bot rig and motion, adapted only to the existing hero rectangle.
 * No network, demo UI, global public API, or audio. Canvas never intercepts navigation. */
export function mountReaperHero(container:HTMLElement,signal:AbortSignal,onReady:()=>void,onFailure:()=>void){
 if(signal.aborted)return;
 let policyEconomy=readPerformanceTier()==='economy';
 const lowPower=()=>policyEconomy;
 let renderer:THREE.WebGLRenderer;
 try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:!lowPower(),powerPreference:'low-power'});}catch{onFailure();return;}
 const gl=renderer.getContext();
 let software=false,integratedIntel=false;
 try{const debug=gl.getExtension('WEBGL_debug_renderer_info');const gpu=String(gl.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER));software=/swiftshader|llvmpipe|softpipe|software|basic render/i.test(gpu);integratedIntel=/intel/i.test(gpu);}catch{/* ordinary renderer */}
 const coarse=window.matchMedia('(pointer: coarse), (max-width: 640px)');
 const economical=software||integratedIntel||coarse.matches||lowPower();
 const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
 const arrivalAllowed=()=>allowHeroArrival({reduced:motion.matches,economy:lowPower(),motionOff:document.documentElement.dataset.motion==='off'});
 const syncHandoff=()=>{container.dataset.reaperHandoff=!software&&arrivalAllowed()?'smooth':'immediate';};
 syncHandoff();
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,economical?1:1.5));
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0x000000,0);
 const canvas=renderer.domElement;
 canvas.style.setProperty('pointer-events','none','important');
 canvas.style.display='block'; canvas.setAttribute('aria-hidden','true');
 container.appendChild(canvas);
 const scene=new THREE.Scene();
 const camera=new THREE.OrthographicCamera(-2.28,2.28,2.28,-2.28,.1,45);
 camera.position.set(.52,.24,6.4);camera.lookAt(-.04,.12,0);
 const group=new THREE.Group();group.position.y=.08;scene.add(group);
 const eyeCanvas=createEyeCanvasController(economical?256:512,true);
 const rig=buildReaperRig({faceTexture:eyeCanvas.texture,palette:'slateSilver'});group.add(rig.root);
 const holo=createHoloPanelsSystem();group.add(holo.group);
 const vfx=createReaperVfxSystem();group.add(vfx.group);
 const drift=createDriftSymbolsSystem(economical?14:22,true);group.add(drift.group);
 const blink=createBlinkState(),gaze=createGazeState(),emoteState=createEmoteState(),blender=createEmoteBlender();
 const caster=new THREE.Raycaster(),ndc=new THREE.Vector2();
 const idle=createHeroIdleState();
 let tap=0,visible=false,autoVisible=false,disposed=false,ready=false,raf=0,timer=0,sim=0,prev=performance.now(),lastEye=-1000,lastHover=0,lastRender=-1000;
 let width=1,height=1,wide=false,covered=false;
 const cover=document.getElementById('services');
 const header=document.querySelector('nav[aria-label="Main navigation"]')?.parentElement;
 let rail=header?.offsetHeight??73;
 let displayedEmote:EmoteName|null=null;
 let arrivalStart:number|null=null;
 const startArrival=()=>{resetHeroIdleWait(idle);arrivalStart=arrivalAllowed()?performance.now():null;schedule();};
 const stopArrival=()=>{resetHeroIdleWait(idle);arrivalStart=null;schedule();};
 container.dataset.reaperEmote='idle';container.dataset.reaperTapCount='0';container.dataset.reaperWide='false';
 container.dataset.reaperCovered='false';
 const canRun=()=>!disposed&&!signal.aborted&&visible&&!covered&&!document.hidden;
 function updateCoverage(){
   const next=Boolean(cover&&cover.getBoundingClientRect().top<=rail);
   if(next!==covered){covered=next;container.dataset.reaperCovered=String(next);visibility();}
 }
 function resize(){
   const w=Math.max(1,container.clientWidth),h=Math.max(1,container.clientHeight),aspect=w/h;
   width=w;height=h;rail=header?.offsetHeight??73;
   renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,economical||coarse.matches||lowPower()?1:1.5));
   updateCoverage();
   const halfH=aspect<.86?2.28*.86/aspect:2.28;
   const extra=wide?Math.round(Math.min(250,h*.48)):0;
   camera.left=-halfH*aspect;camera.right=halfH*aspect;camera.top=halfH+extra*2*halfH/h;camera.bottom=-halfH;
   // Extend the same draw surface just for wide choreography; projection retains normal framing.
   camera.updateProjectionMatrix();renderer.setSize(w,h+extra,false);
   canvas.style.setProperty('position','absolute','important');
   canvas.style.setProperty('top',`${-extra}px`,'important');
   canvas.style.setProperty('height',`${h+extra}px`,'important');
   if(canRun())schedule();
 }
 function coords(e:PointerEvent){
   const rect=container.getBoundingClientRect();if(rect.width<=0||rect.height<=0)return null;
   return {x:(e.clientX-rect.left)/rect.width*2-1,y:1-(e.clientY-rect.top)/rect.height*2};
 }
 function hit(e:PointerEvent){
   const r=canvas.getBoundingClientRect();
   const x=(e.clientX-r.left)/r.width*2-1,y=1-(e.clientY-r.top)/r.height*2;
   if(!r.width||!r.height||Math.abs(x)>1||Math.abs(y)>1||!rig.root.visible)return false;
   ndc.set(x,y);caster.setFromCamera(ndc,camera);return caster.intersectObject(rig.bodyGroup,true).length>0;
 }
 const ui=(e:PointerEvent)=>e.target instanceof Element&&e.target.closest('a, button, input, select, textarea, label, [data-ui-control]');
 function move(e:PointerEvent){
   if(!canRun()||motion.matches)return;
   const p=coords(e);if(!p)return;
   setGazeTarget(gaze,THREE.MathUtils.clamp(p.x,-1,1),THREE.MathUtils.clamp(p.y,-1,1));
   if(!software&&e.pointerType!=='touch'&&performance.now()-lastHover>80){
     lastHover=performance.now();container.style.cursor=!ui(e)&&hit(e)?'pointer':'';
   }
 }
 function activate(){
   if(!canRun()||motion.matches||!ready)return;
   const selected=pickHeroReaction(tap++);
   resetHeroIdleWait(idle);
   playEmote(emoteState,selected);lastEye=-1000;
   container.dataset.reaperTapCount=String(tap);
 }
 function down(e:PointerEvent){
   if(!e.isPrimary||e.button!==0||!canRun()||motion.matches||ui(e))return;
   const p=coords(e);
   // A central hit zone remains available while teleport/flight moves or hides the rig.
   if(!hit(e)&&!(emoteState.active&&p&&Math.abs(p.x)<.33&&Math.abs(p.y)<.4))return;
   activate();
 }
 function keydown(e:KeyboardEvent){
   if(e.key!=='Enter'&&e.key!==' ')return;
   if(e.repeat||!canRun()||motion.matches)return;
   e.preventDefault();activate();
 }
 function leave(){setGazeTarget(gaze,0,0);container.style.cursor='';}
 function cancel(){if(raf)cancelAnimationFrame(raf);if(timer)window.clearTimeout(timer);raf=timer=0;}
 function schedule(){
   if(!canRun()||raf||timer||width<2||height<2)return;
   if((economical||coarse.matches||lowPower())&&!motion.matches){
    const active=arrivalStart!==null||!!emoteState.active;
    const delay=software?(active?35:80):lowPower()?(active?35:65):18;
    timer=window.setTimeout(()=>{timer=0;raf=requestAnimationFrame(tick);},delay);
   }
   else raf=requestAnimationFrame(tick);
 }
 function tick(now:number){
   raf=0;
   if(!canRun())return;
   const reduce=motion.matches,dt=reduce?.001:Math.min(.08,Math.max(.001,(now-prev)/1000));prev=now;
   if(!reduce)sim+=dt;
   const openness=stepBlinkState(blink,dt,reduce),look=stepGazeState(gaze,dt,reduce);
   const introPhase=container.closest("#overview")?.getAttribute("data-hero-intro");
   const arrivalPermitted=arrivalAllowed();
   if(!arrivalPermitted)arrivalStart=null;
   const waiting=introPhase==="waiting"&&arrivalPermitted;
   const arriving=arrivalStart!==null&&arrivalPermitted;
   // Count only presented idle frames: never restart choreography in flight, in its
   // blend-out, during the welcome sequence or while most of the hero is offscreen.
   const automatic=stepHeroIdle(idle,dt,{
     enabled:ready&&!software&&!lowPower()&&!reduce&&document.documentElement.dataset.motion!=='off',
     visible:autoVisible,
     standing:!waiting&&!arriving&&introPhase!=="playing"&&!emoteState.active&&blender.blendElapsed>=blender.blendDuration,
   });
   if(automatic){playEmote(emoteState,automatic);lastEye=-1000;}
   let pose=stepEmoteBlender(blender,stepEmoteState(emoteState,dt,reduce),dt,reduce);
   if(waiting||arriving){
     const entrance=sampleHeroArrival(arrivalStart===null?0:Math.max(0,now-arrivalStart));
     // Welcome animation is separate from the original tap/idle Portal Slash.
     pose=createNeutralEmoteOverride();
     pose.rigVisible=entrance.visible;pose.rootScale=entrance.scale;
     pose.rootY=entrance.y;pose.rootZ=entrance.z;pose.bodyPitch=entrance.pitch;
     pose.rootRotY=entrance.yaw;pose.scytheRotZ=entrance.scytheRotZ;pose.cloakRippleBoost=entrance.cloakRippleBoost;
     pose.vfxPortal.p2Alpha=entrance.portalAlpha;pose.vfxPortal.p2X=0;pose.vfxPortal.p2Y=.22;pose.vfxPortal.p2Z=-.25;
     container.dataset.reaperArrival=entrance.phase;
   } else {container.dataset.reaperArrival="settled";}

   if(pose.active!==displayedEmote){
      displayedEmote=pose.active;container.dataset.reaperEmote=pose.active??'idle';
      const elevate=isWideHeroEmote(pose.active);
      if(elevate!==wide){wide=elevate;container.dataset.reaperWide=String(wide);resize();}
   }
   // Increase the settled model, without enlarging its canvas. Preserve safe wide-flight framing.
   const heroScale=width<360?1.05:1.10;
   const flightEnvelope=isWideHeroEmote(pose.active)?Math.min(1,Math.max(0,Math.sin(Math.PI*pose.progress))*2.5):0;
   const framing=heroFramingScale(pose.active,pose.progress,camera.right)*(1+(heroScale-1)*(1-flightEnvelope));
   group.scale.setScalar(THREE.MathUtils.lerp(group.scale.x,framing,1-Math.exp(-10*dt)));
   group.position.y=THREE.MathUtils.lerp(group.position.y,.08+heroFlightLift(pose.active,pose.progress),1-Math.exp(-12*dt));
   const gx=pose.gazeOverrideX??look.x,gy=pose.gazeOverrideY??look.y;
   if(now-lastEye>=(software?70:economical?33:16)){
     lastEye=now;eyeCanvas.render({timeSec:sim,shape:pose.eyeShapeOverride??'normal',openness,opennessLeft:pose.opennessLeft,opennessRight:pose.opennessRight,gazeX:gx,gazeY:gy,glitchIntensity:pose.glitchIntensity,rebootProgress:pose.rebootProgress,reducedMotion:reduce});
   }
   rig.applyPose(evalIdlePose(sim,gx,gy,reduce),pose,sim,reduce);
   holo.update({alpha:pose.holoAlpha,orbitAngle:pose.holoOrbitAngle,timeSec:sim,camera});
   vfx.update(pose,sim,camera,arriving);drift.update(sim,camera,reduce);
   if(now-lastRender>=0){renderer.render(scene,camera);lastRender=now;}
   if(!ready){ready=true;onReady();}
   if(!reduce&&(!waiting||arriving))schedule();
 }
 function visibility(){cancel();prev=performance.now();if(canRun())schedule();}
 const intersection=new IntersectionObserver(entries=>{const entry=entries[0];visible=entry?.isIntersecting??false;autoVisible=visible&&(entry?.intersectionRatio??0)>=.45;visibility();},{threshold:[.01,.45]});
 intersection.observe(container);
 window.addEventListener('scroll',updateCoverage,{passive:true});
 const sizeObserver=new ResizeObserver(resize);sizeObserver.observe(container);
 const stopPerformance=watchPerformanceTier(()=>{policyEconomy=readPerformanceTier()==='economy';if(!arrivalAllowed())arrivalStart=null;syncHandoff();resize();visibility();});
 motion.addEventListener('change',visibility);
 window.addEventListener('hd:hero-arrival-start',startArrival);window.addEventListener('hd:hero-arrival-stop',stopArrival);
 document.addEventListener('visibilitychange',visibility);
 window.addEventListener('pointermove',move,{passive:true});window.addEventListener('pointerdown',down,{passive:true});container.addEventListener('keydown',keydown);document.addEventListener('pointerleave',leave,{passive:true});
 const lost=(e:Event)=>{e.preventDefault();cancel();onFailure();};
 canvas.addEventListener('webglcontextlost',lost);
 resize();
 function cleanup(){
   if(disposed)return;disposed=true;cancel();stopPerformance();intersection.disconnect();sizeObserver.disconnect();window.removeEventListener('scroll',updateCoverage);
   motion.removeEventListener('change',visibility);
   window.removeEventListener('hd:hero-arrival-start',startArrival);window.removeEventListener('hd:hero-arrival-stop',stopArrival);document.removeEventListener('visibilitychange',visibility);
   window.removeEventListener('pointermove',move);window.removeEventListener('pointerdown',down);container.removeEventListener('keydown',keydown);document.removeEventListener('pointerleave',leave);
   canvas.removeEventListener('webglcontextlost',lost);container.style.cursor='';
   vfx.dispose();holo.dispose();drift.dispose();rig.dispose();eyeCanvas.dispose();renderer.dispose();if(canvas.parentNode===container)canvas.remove();
 }
 signal.addEventListener('abort',cleanup,{once:true});
 if(signal.aborted)cleanup();
}
