import test from 'node:test';import assert from 'node:assert/strict';
import {landingMotionMode,portalMotionMode,allowEconomyMotion,allowLightMotion,classifyPerformance} from '../lib/performance-tier.ts';
const mobile={compact:true,coarse:true,reduced:false};
const desktop={compact:false,coarse:false,reduced:false};
test('320/360/390/393/430/768 phones use finite ordinary card motion, despite native support',()=>{
 for(const width of [320,360,390,393,430,768]){
  assert.equal(landingMotionMode({tier:classifyPerformance(mobile),allowed:allowLightMotion(mobile),nativeTimeline:true,compactOrTouch:width<=849}),'on');
 }
});
test('any coarse pointer and older browser without full timeline uses observer fallback',()=>{
 for(const compactOrTouch of [true,false])assert.equal(landingMotionMode({tier:'full',allowed:true,nativeTimeline:false,compactOrTouch}),'on');
});
test('full fine desktop uses hybrid finite card/caption motion and retains native inner scroll and 3D',()=>{
 assert.equal(landingMotionMode({tier:classifyPerformance(desktop),allowed:true,nativeTimeline:true,compactOrTouch:false}),'hybrid');
 assert.equal(portalMotionMode({tier:'full',allowed:true,narrow:false}),'3d');
 assert.equal(portalMotionMode({tier:'full',allowed:true,narrow:true}),'lite');
});
test('economy hardware, save-data, slow connection use existing light transforms, never portal WebGL',()=>{
 for(const override of [{memory:2},{cores:2},{saveData:true},{effectiveType:'2g'},{effectiveType:'slow-2g'}]){
  const signals={...desktop,...override};
  const tier=classifyPerformance(signals),allowed=allowLightMotion(signals);
  assert.equal(tier,'economy');assert.equal(allowed,true);
  assert.equal(landingMotionMode({tier,allowed,nativeTimeline:true,compactOrTouch:false}),'on');
  assert.equal(portalMotionMode({tier,allowed,narrow:false}),'lite');
 }
 // Optional network-sensitive effects retain the conservative original policy.
 assert.equal(allowEconomyMotion({reduced:false,saveData:true}),false);
});
test('explicit reduced motion and motion-off still block all lightweight entry and portal motion',()=>{
 for(const signals of [{reduced:true},{reduced:false,motionOff:true}]){
  const allowed=allowLightMotion(signals);assert.equal(allowed,false);
  assert.equal(landingMotionMode({tier:'economy',allowed,nativeTimeline:true,compactOrTouch:true}),'blocked');
  assert.equal(portalMotionMode({tier:'economy',allowed,narrow:true}),'static');
 }
});
