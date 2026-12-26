export const SCRATCH_POOL_SIZE = 12;
export const SCRATCH_FADE_MS = 360;
type Point = {x:number;y:number};
export function scratchSegment(previous:Point,current:Point,elapsed:number) {
 const dx=current.x-previous.x,dy=current.y-previous.y,distance=Math.hypot(dx,dy);
 if(!Number.isFinite(distance)||!Number.isFinite(elapsed)||elapsed<24||distance<5||distance>80)return null;
 const length=Math.min(48,distance),ratio=length/distance;
 return {x:current.x-dx*ratio,y:current.y-dy*ratio,length,angle:Math.atan2(dy,dx)*180/Math.PI};
}
