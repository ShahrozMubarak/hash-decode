import * as THREE from 'three';
import { buildReaperRig } from './rig';
import { createEyeCanvasController } from './eyeCanvas';
import { createNeutralEmoteOverride,evalEmote } from './emotes';
import { evalIdlePose } from './life';
const smooth=(a:number,b:number,t:number)=>{const x=THREE.MathUtils.clamp((t-a)/(b-a),0,1);return x*x*(3-2*x);};
export function mountPortalReaper(el:HTMLElement){
  let renderer:THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:false,powerPreference:'low-power'});}catch{return null;}
  renderer.setPixelRatio(Math.min(1,window.devicePixelRatio||1));renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
  const eye=createEyeCanvasController(256,true),rig=buildReaperRig({faceTexture:eye.texture,palette:'slateSilver'});
  const scene=new THREE.Scene();scene.add(rig.root);
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,40);camera.position.set(.3,.1,7);camera.lookAt(0,0,0);
  const canvas=renderer.domElement;canvas.setAttribute('aria-hidden','true');el.appendChild(canvas);
  let disposed=false,w=0,h=0;
  function render(p:number){
    if(disposed)return false;
    const width=el.clientWidth,height=el.clientHeight;if(!width||!height)return false;
    if(width!==w||height!==h){w=width;h=height;const half=width<650?2.85:2.45;const aspect=w/h;camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
    let pose=createNeutralEmoteOverride();
    const entry=smooth(.02,.31,p),journey=smooth(.33,.72,p),exit=smooth(.73,.98,p);
    if(p<.33){pose=evalEmote('portalSlash',THREE.MathUtils.lerp(0,.43,entry));}
    else if(p<.73){pose=evalEmote('soulFly',.25+journey*.39);}
    else{pose=evalEmote('portalSlash',.55+exit*.45);}
    // Keep the original slash, cloak streaming and flight pose; spatial path is authored for this scroll chapter.
    pose.rigVisible=true;pose.rootX=p<.33?(-1.6+entry*1.6):p<.73?Math.sin(journey*Math.PI*2)*.52:(1-exit)*.32;
    pose.rootY=.15+Math.sin(journey*Math.PI)*.30;pose.rootZ=0;
    pose.rootScale=p<.33?.84*(1-entry)+.12*entry:p<.73?.24+.61*Math.sin(journey*Math.PI):.18+.72*exit;
    pose.rootRotY=p<.33?entry*.65:Math.sin(journey*Math.PI*2)*.44;pose.rootRotZ=p<.33?-entry*.28:Math.sin(journey*Math.PI*2)*.15;
    eye.render({timeSec:p*8,shape:pose.eyeShapeOverride??'normal',openness:1,gazeX:0,gazeY:0,reducedMotion:false});
    rig.applyPose(evalIdlePose(p*7,0,0,false),pose,p*7,false);renderer.render(scene,camera);return true;
  }
  function dispose(){if(disposed)return;disposed=true;rig.dispose();eye.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove();}
  return {render,dispose};
}
