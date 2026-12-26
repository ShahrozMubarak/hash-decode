import test from 'node:test';
import assert from 'node:assert/strict';
import {allowHeroArrival,sampleHeroArrival,HERO_ARRIVAL_PORTAL_MS,HERO_ARRIVAL_PHASE_EMERGING_MS,HERO_ARRIVAL_SETTLED_MS} from '../lib/reaper/hero-arrival.ts';

test('preserves initial card/BUILD portal schedule and final neutral state',()=>{
 assert.equal(HERO_ARRIVAL_PORTAL_MS,1510);
 assert.equal(HERO_ARRIVAL_PHASE_EMERGING_MS,1980);
 assert.equal(HERO_ARRIVAL_SETTLED_MS,2600);
 assert.equal(sampleHeroArrival(1509).phase,'waiting');
 assert.equal(sampleHeroArrival(1510).phase,'portal');
 assert.equal(sampleHeroArrival(1979).phase,'portal');
 assert.equal(sampleHeroArrival(1980).phase,'emerging');
 assert.equal(sampleHeroArrival(2600).phase,'settled');
 const end=sampleHeroArrival(2700);
 assert.equal(end.visible,true);
 for(const key of ['y','z','pitch','yaw','scytheRotZ','cloakRippleBoost','portalAlpha'])
  assert.ok(Math.abs(end[key])<1e-12,key);
 assert.equal(end.scale,1);
});
test('portal opens before rig appears, tiny visible start and controlled overshoot',()=>{
 assert.equal(sampleHeroArrival(1695).portalAlpha,1);
 assert.equal(sampleHeroArrival(1695).visible,false);
 let first=null;
 for(let t=1510;t<2600;t++){const p=sampleHeroArrival(t);if(p.visible){first=p;break}}
 assert.ok(first);assert.ok(first.scale>.015&&first.scale<.02);
 assert.equal(sampleHeroArrival(2380).scale,1.04);
 assert.equal(sampleHeroArrival(2600).scale,1);
});
test('at 25–60fps sampling there is no abrupt scale jump at portal or settle boundary',()=>{
 for(const interval of [16.667,33.333,40]){
  let prev=sampleHeroArrival(1510);
  for(let t=1510+interval;t<2700;t+=interval){const next=sampleHeroArrival(t);
   assert.ok(Math.abs(next.scale-prev.scale)<.102, 'scale '+t);
   assert.ok(Math.abs(next.y-prev.y)<.032,'y '+t);
   assert.ok(Math.abs(next.z-prev.z)<.045,'z '+t);
   assert.ok(next.scale<=1.04);
   prev=next;
  }
 }
});
test('invalid or negative elapsed time is safely hidden at the waiting frame',()=>{
 for(const t of [NaN,Infinity,-123]){const p=sampleHeroArrival(t);assert.equal(p.phase,'waiting');assert.equal(p.visible,false);assert.equal(p.portalAlpha,0)}
});

test('live preference changes reject the hidden welcome and allow an immediate ordinary frame',()=>{
 const full={reduced:false,economy:false,motionOff:false};
 assert.equal(allowHeroArrival(full),true);
 for(const key of ['reduced','economy','motionOff']){
  const changed={...full,[key]:true};
  assert.equal(allowHeroArrival(changed),false);
 }
 assert.equal(allowHeroArrival(full),true);
});
