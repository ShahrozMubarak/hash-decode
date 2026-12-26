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
 const media=['(max-width: 640px)','(pointer: coarse)','(prefers-reduced-motion: reduce)'].map(q=>matchMedia(q));
 const net=(navigator as Device).connection;
 for(const m of media)m.addEventListener('change',callback);
 net?.addEventListener('change',callback);
 return()=>{for(const m of media)m.removeEventListener('change',callback);net?.removeEventListener('change',callback);};
}
