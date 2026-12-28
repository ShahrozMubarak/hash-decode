/** Small deterministic, damped simulation, adapted from the AI Studio component. */
export const GLYPHS = ['{','}','[',']','(',')','<','>','#',';','$','%','=','+'] as const;
export const PIECES = [
  [-2.85,1.10,0,2,-.35,1.27],[-1.74,1.52,1,2,.32,.97],[-.59,1.28,0,0,.29,1.12],
  [.57,1.57,1,2,-.37,1.30],[1.75,1.30,2,1,.26,.98],[2.90,1.13,0,2,.36,1.12],
  [-3.28,.01,3,0,.32,.86],[-2.02,.13,1,2,-.41,1.26],[-.74,.05,4,1,-.26,1.04],
  [.52,.14,0,2,.32,1.32],[1.76,.05,5,0,-.29,1.10],[3.12,.03,8,1,.24,.91],
  [-2.80,-1.16,1,2,.43,1.17],[-1.71,-1.40,6,0,-.27,.91],[-.56,-1.19,7,1,.35,1.03],
  [.68,-1.37,9,2,-.31,.75],[1.76,-1.30,10,0,.26,.96],[2.94,-1.12,11,1,-.34,.83],
  [-3.57,-.84,12,2,.36,.69],[3.64,1.02,13,0,-.25,.72],
] as const;
/** Deterministic drifting targets: a small scroll pulse spreads and twists the cluster. */
export function floatingTarget(i:number,t:number,scroll:number,spreadX=1){
  const [x,y,,,rz]=PIECES[i],phase=i*2.399963,twist=scroll*.17;
  const cx=x*Math.cos(twist)-y*Math.sin(twist),cy=x*Math.sin(twist)+y*Math.cos(twist);
  return {x:cx*spreadX*(1+Math.abs(scroll)*.12)+Math.sin(t*.78+phase)*.33,
    y:cy+Math.cos(t*.91+phase)*.35,z:Math.sin(t*.57+phase)*.32,
    rx:Math.sin(t*.83+phase)*.42,ry:Math.cos(t*.69+phase)*.63,
    rz:rz+Math.sin(t*.93+phase)*.44+scroll*.32};
}
/** Hover expands beyond the camera edges while leaving the physical solver bounded. */
export function hoverTarget(x:number,y:number,visW:number,visH:number,amount:number){
 const a=Math.max(0,Math.min(1,amount));
 return {x:x*(1+a*Math.max(.82,visW/3.0-.80)),y:y*(1+a*Math.max(.95,visH/1.36-.65))};
}
export type Body={x:number;y:number;z:number;vx:number;vy:number;vz:number;rx:number;ry:number;rz:number;avx:number;avy:number;avz:number;tx:number;ty:number;tz:number;trz:number;trx:number;try:number;radius:number};
export type Pointer={on:boolean;x:number;y:number;vx:number;vy:number};
export const clamp=(n:number,lim:number)=>Math.max(-lim,Math.min(lim,n));
export function makeBodies():Body[]{return PIECES.map(([tx,ty,,,rz,size],i)=>({x:tx*1.16,y:ty*1.16,z:(i%3-1)*.06+.18,vx:0,vy:0,vz:0,rx:.25,ry:-.2,rz,avx:0,avy:0,avz:0,tx,ty,tz:(i%3-1)*.06,trz:rz,trx:0,try:0,radius:.43*size}));}
export function stepBlocks(bodies:Body[],ptr:Pointer,bx:number,by:number,delta:number){
  const dt=Math.max(0,Math.min(1/30,delta)),ld=Math.exp(-5.4*dt),ad=Math.exp(-4.8*dt);
  for(const b of bodies){
    b.vx+=(b.tx-b.x)*8.5*dt;b.vy+=(b.ty-b.y)*8.5*dt;b.vz+=(b.tz-b.z)*10*dt;
    b.avx+=(b.trx-b.rx)*7*dt;b.avy+=(b.try-b.ry)*7*dt;b.avz+=(b.trz-b.rz)*7*dt;
    if(ptr.on){
      const dx=b.x-ptr.x,dy=b.y-ptr.y,d=Math.hypot(dx,dy);
      if(d<3.0){const f=(1-d/3.0)**2;
        b.vx+=(d>.001?dx/d:1)*f*42*dt+ptr.vx*f*.42;
        b.vy+=(d>.001?dy/d:0)*f*42*dt+ptr.vy*f*.42;
        b.avx+=ptr.vy*f*.32;b.avy-=ptr.vx*f*.32;
        b.avz+=(dx*ptr.vy-dy*ptr.vx)*f*.24;
      }
    }
    b.vx=clamp(b.vx*ld,11);b.vy=clamp(b.vy*ld,11);b.vz=clamp(b.vz*ld,8);
    b.avx=clamp(b.avx*ad,12);b.avy=clamp(b.avy*ad,12);b.avz=clamp(b.avz*ad,12);
    b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.rx+=b.avx*dt;b.ry+=b.avy*dt;b.rz+=b.avz*dt;
  }
  ptr.vx*=.72;ptr.vy*=.72;
  for(let pass=0;pass<2;pass++)for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){
    const a=bodies[i],b=bodies[j],dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,d=Math.hypot(dx,dy,dz);
    const separation=a.radius+b.radius;if(d>=separation)continue;
    const nx=d>.0001?dx/d:1,ny=d>.0001?dy/d:0,nz=d>.0001?dz/d:0,pen=(separation-d)*.5;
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
