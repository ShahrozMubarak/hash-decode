import test from 'node:test';
import assert from 'node:assert/strict';
import {PORTAL_DURATION_MS,newPortalClock,advancePortalClock,pausePortalClock} from '../lib/portal-playback.ts';
test('visible elapsed time advances journey through all phases with no scroll input',()=>{
 const clock=newPortalClock();let p=advancePortalClock(clock,0,true);
 assert.equal(p,0);
 for(let now=100;now<=PORTAL_DURATION_MS;now+=100){p=advancePortalClock(clock,now,true);}
 assert.equal(p,1);
 assert.equal(advancePortalClock(clock,PORTAL_DURATION_MS+100,true),1);
});
test('offscreen and hidden time do not count; resume remaining journey',()=>{
 const clock=newPortalClock();advancePortalClock(clock,0,true);advancePortalClock(clock,100,true);
 assert.equal(advancePortalClock(clock,5000,false),100/PORTAL_DURATION_MS);
 assert.equal(advancePortalClock(clock,10000,true),100/PORTAL_DURATION_MS);
 assert.equal(advancePortalClock(clock,10100,true),200/PORTAL_DURATION_MS);
 pausePortalClock(clock);assert.equal(advancePortalClock(clock,99999,true),200/PORTAL_DURATION_MS);
});
test('a stalled frame cannot skip the whole journey',()=>{
 const clock=newPortalClock();advancePortalClock(clock,0,true);
 assert.equal(advancePortalClock(clock,5000,true),180/PORTAL_DURATION_MS);
});
