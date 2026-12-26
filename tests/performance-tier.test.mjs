import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyPerformance} from '../lib/performance-tier.ts';
const baseline={compact:false,coarse:false,reduced:false};
test('unconstrained desktop and unknown capabilities preserve full presentation',()=>{
 assert.equal(classifyPerformance(baseline),'full');
 assert.equal(classifyPerformance({...baseline,memory:8,cores:8,effectiveType:'4g'}),'full');
});
test('ordinary four-core desktops and responsive touch devices retain full editorial motion',()=>{
 for(const signals of [{cores:4,memory:4,effectiveType:'4g'},{compact:true},{coarse:true},{compact:true,coarse:true,cores:4,memory:4},{effectiveType:'3g'}])assert.equal(classifyPerformance({...baseline,...signals}),'full');
});
for(const [name,signals] of Object.entries({reduced:{reduced:true},saveData:{saveData:true},lowMemory:{memory:2},lowCore:{cores:2},slow2g:{effectiveType:'slow-2g'},twoG:{effectiveType:'2g'}})){
 test(name+' chooses economy',()=>assert.equal(classifyPerformance({...baseline,...signals}),'economy'));
}
test('unavailable hardware values are not treated as positive constraints',()=>assert.equal(classifyPerformance({...baseline,memory:0,cores:0,effectiveType:'unknown'}),'full'));
