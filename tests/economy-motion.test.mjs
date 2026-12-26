import test from 'node:test';
import assert from 'node:assert/strict';
import {allowEconomyMotion,classifyPerformance} from '../lib/performance-tier.ts';
test('economy tier still permits low-cost motion on constrained hardware',()=>{
 assert.equal(classifyPerformance({compact:false,coarse:false,reduced:false,cores:2}),'economy');
 assert.equal(allowEconomyMotion({reduced:false,effectiveType:'4g'}),true);
});
test('compact economy devices may animate without requesting assets',()=>{
 assert.equal(classifyPerformance({compact:true,coarse:true,reduced:false,memory:2}),'economy');
 assert.equal(allowEconomyMotion({reduced:false,effectiveType:'3g'}),true);
 assert.equal(allowEconomyMotion({reduced:false}),true);
});
test('economy motion honours explicit accessibility and data preferences',()=>{
 for(const signals of [{reduced:true},{reduced:false,motionOff:true},{reduced:false,saveData:true},{reduced:false,effectiveType:'slow-2g'},{reduced:false,effectiveType:'2g'}])assert.equal(allowEconomyMotion(signals),false);
});
