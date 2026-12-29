import test from 'node:test';
import assert from 'node:assert/strict';
import {mantaPixelRatio} from '../lib/manta/quality.ts';

test('small mobile launcher uses its full three device pixels even on economy hardware',()=>{
  const dpr=mantaPixelRatio(98,84,3,true);
  assert.equal(dpr,3);
  assert.deepEqual([Math.floor(98*dpr),Math.floor(84*dpr)],[294,252]);
});
test('desktop retina and standard screens use sharp backing buffers',()=>{
  assert.equal(mantaPixelRatio(184,144,2,true),2);
  assert.equal(mantaPixelRatio(184,144,1,false),1.5);
});
test('all canvases remain within tight area budgets even on extreme DPR',()=>{
  for(const constrained of [false,true])for(const [w,h] of [[98,84],[148,112],[184,144],[720,480],[1920,1080]]){
    const dpr=mantaPixelRatio(w,h,9,constrained);
    assert.ok(Number.isFinite(dpr)&&dpr>0&&dpr<=3);
    assert.ok(Math.floor(w*dpr)*Math.floor(h*dpr)<=(constrained?131072:196608));
  }
  assert.ok(Number.isFinite(mantaPixelRatio(NaN,0,NaN,true)));
});
