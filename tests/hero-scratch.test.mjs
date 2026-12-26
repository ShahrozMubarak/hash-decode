import test from "node:test";
import assert from "node:assert/strict";
import {scratchSegment,SCRATCH_POOL_SIZE,SCRATCH_FADE_MS} from "../lib/hero-scratch.ts";
test("surface scratches are bounded and anchored along actual motion",()=>{assert.equal(SCRATCH_POOL_SIZE,12);assert.equal(SCRATCH_FADE_MS,360);assert.deepEqual(scratchSegment({x:10,y:20},{x:30,y:20},30),{x:10,y:20,length:20,angle:0});assert.deepEqual(scratchSegment({x:0,y:0},{x:60,y:0},30),{x:12,y:0,length:48,angle:0});});
test("idle, tiny motion, jump and invalid stroke inputs are ignored",()=>{for(const [a,b,t] of [[{x:0,y:0},{x:20,y:0},2],[{x:0,y:0},{x:2,y:0},30],[{x:0,y:0},{x:90,y:0},30],[{x:0,y:0},{x:NaN,y:0},30]])assert.equal(scratchSegment(a,b,t),null);});
