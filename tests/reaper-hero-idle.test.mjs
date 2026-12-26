import test from 'node:test';
import assert from 'node:assert/strict';
import {createHeroIdleState,HERO_IDLE_WAIT_SEC,resetHeroIdleWait,stepHeroIdle} from '../lib/reaper/hero-idle.ts';

const idle={enabled:true,visible:true,standing:true};
const frames=(s,sec,conditions=idle)=>{
 const fired=[];
 for(let i=0;i<Math.round(sec*20);i++){
  const emote=stepHeroIdle(s,.05,conditions);
  if(emote)fired.push(emote);
 }
 return fired;
};
test('seven seconds of standing triggers portal, then teleport, then remaining original emotes in a cycle',()=>{
 const s=createHeroIdleState();
 assert.equal(HERO_IDLE_WAIT_SEC,7);
 assert.deepEqual(frames(s,6.95),[]);
 assert.deepEqual(frames(s,.05),['portalSlash']);
 // Real hero resets the clock each active frame, including blend-out.
 assert.deepEqual(frames(s,4,{...idle,standing:false}),[]);
 assert.deepEqual(frames(s,7),['glitchTeleport']);
 for(const name of ['soulFly','scytheSpin','bugHunt','hello','think','laugh','error','sleep','portalSlash']){
  assert.deepEqual(frames(s,3,{...idle,standing:false}),[]);
  assert.deepEqual(frames(s,7),[name]);
 }
});
test('welcome, live emotes and blend-out never count toward a new automatic animation',()=>{
 const s=createHeroIdleState();
 assert.deepEqual(frames(s,6),[]);
 assert.deepEqual(frames(s,15,{...idle,standing:false}),[]);
 assert.deepEqual(frames(s,6.95),[]);
 assert.deepEqual(frames(s,.05),['portalSlash']);
});
test('offscreen pauses remaining standing time; long suspended frames cannot fast-forward',()=>{
 const s=createHeroIdleState();
 frames(s,3);
 assert.deepEqual(frames(s,30,{...idle,visible:false}),[]);
 assert.ok(Math.abs(s.idleSec-3)<1e-9);
 assert.equal(stepHeroIdle(s,100,idle),null);
 assert.ok(s.idleSec<3.1);
 assert.deepEqual(frames(s,3.9),[]);
 assert.deepEqual(frames(s,.05),['portalSlash']);
});
test('manual interaction and reduced/severe/disabled motion reset the wait without skipping the rotation',()=>{
 const s=createHeroIdleState();
 frames(s,6);
 resetHeroIdleWait(s);
 assert.deepEqual(frames(s,4,{...idle,standing:false}),[]);
 frames(s,6);
 assert.deepEqual(frames(s,15,{...idle,enabled:false}),[]);
 assert.deepEqual(frames(s,6.95),[]);
 assert.deepEqual(frames(s,.05),['portalSlash']);
 frames(s,6);
 resetHeroIdleWait(s);
 assert.deepEqual(frames(s,7),['glitchTeleport']);
});
