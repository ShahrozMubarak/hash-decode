export const DURATION=20000, BLOOM_MS=650, ERROR_MS=400, CELL_COUNT=9;
const choose=(used,rng)=>{const available=Array.from({length:CELL_COUNT},(_,i)=>i).filter(i=>!used.includes(i));return available[Math.min(available.length-1,Math.floor(rng()*available.length))];};
export function initial(best=0){return {phase:'ready',route:[],step:0,score:0,best,deadline:0,phaseAt:0,mistake:null};}
export function start(now,best=0,rng=Math.random){const route=[];while(route.length<3)route.push(choose(route,rng));return {...initial(best),phase:'show',route,deadline:now+DURATION,phaseAt:now};}
export function finish(s){return {...s,phase:'ended',best:Math.max(s.best,s.score),mistake:null};}
export function advance(s,now){if(s.phase==='ready'||s.phase==='ended')return s;if(now>=s.deadline)return finish(s);if(s.phase==='show'&&now>=s.phaseAt+s.route.length*BLOOM_MS)return {...s,phase:'repeat',step:0};if(s.phase==='error'&&now>=s.phaseAt+ERROR_MS)return {...s,phase:'show',phaseAt:now,step:0,mistake:null};return s;}
export function bloom(s,now){return s.phase==='show'?Math.min(s.route.length-1,Math.floor((now-s.phaseAt)/BLOOM_MS)):-1;}
export function remaining(s,now){return s.phase==='ready'?20:s.phase==='ended'?0:Math.max(0,Math.ceil((s.deadline-now)/1000));}
export function select(s,cell,now,rng=Math.random){s=advance(s,now);if(s.phase!=='repeat'||!Number.isInteger(cell)||cell<0||cell>=CELL_COUNT)return s;if(cell!==s.route[s.step])return {...s,phase:'error',phaseAt:now,mistake:cell,step:0};const next={...s,step:s.step+1,score:s.score+1,best:Math.max(s.best,s.score+1)};if(next.step<s.route.length)return next;const route=s.route.length<CELL_COUNT?[...s.route,choose(s.route,rng)]:[...s.route];return {...next,phase:'show',route,phaseAt:now,step:0};}
