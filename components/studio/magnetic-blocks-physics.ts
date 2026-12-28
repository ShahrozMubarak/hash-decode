/** Small deterministic, damped simulation, adapted from the AI Studio component. */
export const PIECES = [
  [-.84,1.62,1,0,.14],[-.98,.56,0,1,-.08],[-1.12,-.56,2,2,.12],[-1.26,-1.62,0,0,-.14],
  [1.26,1.62,0,1,.1],[1.12,.56,2,0,-.06],[.98,-.56,0,1,.14],[.84,-1.62,1,2,3.28],
  [-2.18,.56,1,2,3.14],[.07,.56,2,0,0],[2.32,.56,1,0,0],
  [-2.32,-.56,1,0,3.14],[-.07,-.56,2,1,0],[2.18,-.56,1,1,0],
] as const;
export type Body={x:number;y:number;z:number;vx:number;vy:number;vz:number;rx:number;ry:number;rz:number;avx:number;avy:number;avz:number;tx:number;ty:number;tz:number;trz:number};
export type Pointer={on:boolean;x:number;y:number;vx:number;vy:number};
export const clamp=(n:number,lim:number)=>Math.max(-lim,Math.min(lim,n));
export function makeBodies():Body[]{return PIECES.map(([tx,ty,,,rz],i)=>({x:tx*1.16,y:ty*1.16,z:(i%3-1)*.06+.18,vx:0,vy:0,vz:0,rx:.25,ry:-.2,rz,avx:0,avy:0,avz:0,tx,ty,tz:(i%3-1)*.06,trz:rz}));}
export function stepBlocks(bodies:Body[],ptr:Pointer,bx:number,by:number,delta:number){
  const dt=Math.max(0,Math.min(1/30,delta)),ld=Math.exp(-5.4*dt),ad=Math.exp(-4.8*dt);
  for(const b of bodies){
    b.vx+=(b.tx-b.x)*8.5*dt;b.vy+=(b.ty-b.y)*8.5*dt;b.vz+=(b.tz-b.z)*10*dt;
    b.avx-=b.rx*7*dt;b.avy-=b.ry*7*dt;b.avz+=(b.trz-b.rz)*7*dt;
    if(ptr.on){
      const dx=b.x-ptr.x,dy=b.y-ptr.y,d=Math.hypot(dx,dy);
      if(d<2.1){const f=(1-d/2.1)**2;
        b.vx+=(d>.001?dx/d:1)*f*17*dt+ptr.vx*f*.25;
        b.vy+=(d>.001?dy/d:0)*f*17*dt+ptr.vy*f*.25;
        b.avx+=ptr.vy*f*.22;b.avy-=ptr.vx*f*.22;
        b.avz+=(dx*ptr.vy-dy*ptr.vx)*f*.16;
      }
    }
    b.vx=clamp(b.vx*ld,8);b.vy=clamp(b.vy*ld,8);b.vz=clamp(b.vz*ld,8);
    b.avx=clamp(b.avx*ad,12);b.avy=clamp(b.avy*ad,12);b.avz=clamp(b.avz*ad,12);
    b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.rx+=b.avx*dt;b.ry+=b.avy*dt;b.rz+=b.avz*dt;
  }
  ptr.vx*=.72;ptr.vy*=.72;
  for(let pass=0;pass<2;pass++)for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){
    const a=bodies[i],b=bodies[j],dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,d=Math.hypot(dx,dy,dz);
    if(d>=.86)continue;
    const nx=d>.0001?dx/d:1,ny=d>.0001?dy/d:0,nz=d>.0001?dz/d:0,pen=(.86-d)*.5;
    a.x-=nx*pen;a.y-=ny*pen;a.z-=nz*pen;b.x+=nx*pen;b.y+=ny*pen;b.z+=nz*pen;
    const vn=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny+(b.vz-a.vz)*nz;
    if(vn<0){const imp=-.62*vn;a.vx-=nx*imp;a.vy-=ny*imp;a.vz-=nz*imp;b.vx+=nx*imp;b.vy+=ny*imp;b.vz+=nz*imp;}
  }
  let energy=0;
  for(const b of bodies){
    if(Math.abs(b.x)>bx){b.x=clamp(b.x,bx);b.vx*= -.25;}
    if(Math.abs(b.y)>by){b.y=clamp(b.y,by);b.vy*= -.25;}
    if(Math.abs(b.z)>.55){b.z=clamp(b.z,.55);b.vz*= -.2;}
    energy+=b.vx*b.vx+b.vy*b.vy+b.vz*b.vz+b.avx*b.avx+b.avy*b.avy+b.avz*b.avz;
  }
  return energy;
}
