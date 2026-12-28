import test from 'node:test';
import assert from 'node:assert/strict';
import {makeBodies,stepBlocks} from '../components/studio/magnetic-blocks-physics.ts';
const idle=()=>({on:false,x:0,y:0,vx:0,vy:0});
test('14 finite magnetic pieces converge and sleep without leaving the tray',()=>{
 const bodies=makeBodies(),ptr=idle();assert.equal(bodies.length,14);
 let energy=0;for(let i=0;i<900;i++)energy=stepBlocks(bodies,ptr,5,2.5,1/60);
 assert.ok(energy<.001,energy);
 for(const b of bodies){assert.ok(Math.abs(b.x)<=5&&Math.abs(b.y)<=2.5&&Math.abs(b.z)<=.55);assert.ok(Object.values(b).every(Number.isFinite));}
});
test('near pointer disperses the blocks; far pointer does not alter the state',()=>{
 const near=makeBodies(),far=makeBodies(),base=makeBodies(),n={on:true,x:near[0].x-.3,y:near[0].y,vx:2,vy:1},f={...n,x:100,y:100};
 for(let i=0;i<30;i++){stepBlocks(near,n,5,2.5,1/60);stepBlocks(far,f,5,2.5,1/60);stepBlocks(base,idle(),5,2.5,1/60);}
 assert.ok(Math.hypot(near[0].x-base[0].x,near[0].y-base[0].y)>.05);assert.deepEqual(far,base);
});
test('coincident bodies separate, large deltas remain finite and bounded',()=>{
 const bodies=makeBodies().slice(0,2);Object.assign(bodies[1],{x:bodies[0].x,y:bodies[0].y,z:bodies[0].z,tx:bodies[0].tx,ty:bodies[0].ty,tz:bodies[0].tz});
 stepBlocks(bodies,idle(),4,2.5,8);
 assert.ok(Math.hypot(bodies[0].x-bodies[1].x,bodies[0].y-bodies[1].y,bodies[0].z-bodies[1].z)>.8);
 for(const b of bodies)assert.ok(Object.values(b).every(Number.isFinite));
});
