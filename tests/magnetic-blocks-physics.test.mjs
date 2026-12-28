import test from 'node:test';
import assert from 'node:assert/strict';
import {makeBodies,stepBlocks,PIECES,GLYPHS,floatingTarget,hoverTarget} from '../components/studio/magnetic-blocks-physics.ts';
const idle=()=>({on:false,x:0,y:0,vx:0,vy:0});
test('20 finite magnetic pieces converge without idle drift without leaving the tray',()=>{
 const bodies=makeBodies(),ptr=idle();assert.equal(bodies.length,20);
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

test('glyph mix, medium scale variation and bounded floating targets',()=>{
 assert.equal(GLYPHS.length,14);
 assert.ok(PIECES.filter(p=>p[2]<2).length>PIECES.filter(p=>p[2]>=8).length);
 assert.equal(new Set(PIECES.map(p=>p[3])).size,3);
 assert.ok(PIECES.every(p=>p[5]>=.65&&p[5]<=1.35));
 assert.notDeepEqual(floatingTarget(1,0,0),floatingTarget(1,2,0));
 assert.notDeepEqual(floatingTarget(1,0,0),floatingTarget(1,0,1));
});

test('hover targets can leave the visible card and restore exactly on leave',()=>{
 const w=5,h=2.5;const hovered=hoverTarget(3.6,1.5,w,h,1);assert.ok(hovered.x>w);assert.ok(hovered.y>h);assert.deepEqual(hoverTarget(3.6,1.5,w,h,0),{x:3.6,y:1.5});
});
