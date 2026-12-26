/** Local ephemeral capability policy: no identification, storage, telemetry or user-agent tests. */
export type PerformanceSignals = {compact:boolean;coarse:boolean;reduced:boolean;saveData?:boolean;effectiveType?:string;memory?:number;cores?:number};
export function classifyPerformance(s:PerformanceSignals):'economy'|'full' {
 // A narrow viewport, touch pointer or older four-core CPU alone is not
 // evidence of a slow device. Responsive stages already cap DPR and frame
 // cadence individually; reserve static chapters for severe constraints.
 return s.reduced||s.saveData===true||['slow-2g','2g'].includes(s.effectiveType??'')||
  (typeof s.memory==='number'&&s.memory>0&&s.memory<=2)||(typeof s.cores==='number'&&s.cores>0&&s.cores<=2)?'economy':'full';
}
/** Economy motion is paint-light, but never override reduced motion or data-saver/slow network preferences. */
export function allowEconomyMotion(s:{reduced:boolean;motionOff?:boolean;saveData?:boolean;effectiveType?:string}):boolean {
 return !s.reduced&&!s.motionOff&&s.saveData!==true&&!['slow-2g','2g'].includes(s.effectiveType??'');
}
/** Native scroll timelines are optional; a short observer animation works even
 * when the browser lacks the complete (named timeline + range) CSS feature. */
export function landingMotionMode(s:{tier:'economy'|'full';allowed:boolean;nativeTimeline:boolean;smallFrame:boolean}):'off'|'blocked'|'on'|'frame' {
 if(!s.allowed)return 'blocked';
 return s.tier==='economy'||!s.nativeTimeline?'on':s.smallFrame?'frame':'off';
}
export function readLandingMotionMode() {
 if(typeof window==='undefined')return 'off' as const;
 const css=window.CSS;
 const nativeTimeline=Boolean(css?.supports('animation-timeline','view()')&&css.supports('view-timeline-name','--hd-card-reveal')&&css.supports('animation-range','entry 0% cover 20%'));
 return landingMotionMode({tier:readPerformanceTier(),allowed:readEconomyMotionAllowed(),nativeTimeline,smallFrame:matchMedia('(max-width:400px)').matches});
}
export function portalMotionMode(s:{tier:'economy'|'full';allowed:boolean;narrow:boolean}):'static'|'lite'|'3d' {
 return !s.allowed?'static':s.tier==='economy'||s.narrow?'lite':'3d';
}
export function readEconomyMotionAllowed():boolean {
 if(typeof window==='undefined')return false;
 const n=navigator as Device;
 return allowEconomyMotion({reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,motionOff:document.documentElement.dataset.motion==='off',saveData:n.connection?.saveData,effectiveType:n.connection?.effectiveType});
}
type Network = EventTarget & {saveData?:boolean;effectiveType?:string};
type Device = Navigator & {connection?:Network;deviceMemory?:number};
export function readPerformanceTier(): 'economy'|'full' {
 if(typeof window==='undefined')return 'full';
 const n=navigator as Device;
 return classifyPerformance({compact:matchMedia('(max-width: 640px)').matches,coarse:matchMedia('(pointer: coarse)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,saveData:n.connection?.saveData,effectiveType:n.connection?.effectiveType,memory:n.deviceMemory,cores:n.hardwareConcurrency});
}
export function watchPerformanceTier(callback:()=>void):()=>void {
 const media=['(max-width: 400px)','(max-width: 640px)','(pointer: coarse)','(prefers-reduced-motion: reduce)'].map(q=>matchMedia(q));
 const net=(navigator as Device).connection;
 for(const m of media)m.addEventListener('change',callback);
 net?.addEventListener('change',callback);
 return()=>{for(const m of media)m.removeEventListener('change',callback);net?.removeEventListener('change',callback);};
}
