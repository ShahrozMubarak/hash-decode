/** One visible-time journey per visit. No scroll position or wall-clock state. */
export const PORTAL_DURATION_MS=8000;
export type PortalClock={elapsedMs:number;lastFrame:number|null};
export function newPortalClock():PortalClock{return {elapsedMs:0,lastFrame:null};}
export function pausePortalClock(clock:PortalClock):void{clock.lastFrame=null;}
export function advancePortalClock(clock:PortalClock,now:number,visible:boolean):number{
 if(!visible||!Number.isFinite(now)){pausePortalClock(clock);return clock.elapsedMs/PORTAL_DURATION_MS;}
 if(clock.lastFrame!==null){
  // A long suspended/blocked frame must not jump directly to the return.
  const delta=Math.max(0,Math.min(180,now-clock.lastFrame));
  clock.elapsedMs=Math.min(PORTAL_DURATION_MS,clock.elapsedMs+delta);
 }
 clock.lastFrame=now;
 return clock.elapsedMs/PORTAL_DURATION_MS;
}
