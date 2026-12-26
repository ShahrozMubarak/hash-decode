// Focus sessions are local workspace records, not AI execution or background notifications.
const MAX_SESSIONS=300, MAX_PROJECTS=100, MIN=60000;
const clock=value=>Number.isSafeInteger(value)&&value>=0;
function projectName(value){if(typeof value!=='string'||!value.trim()||value.trim().length>80||value.trim()==='All projects')throw Error('Enter a project name (up to 80 characters).');return value.trim()}
function idValue(value){if(typeof value!=='string'||!value.trim()||value.length>100)throw Error('Invalid focus session ID');return value}
function session(value,complete=false){
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid focus session');
 const {id,project,startedAt,endAt,durationMs}=value;
 if(!clock(startedAt)||!clock(endAt)||!Number.isSafeInteger(durationMs)||durationMs<MIN||durationMs>480*MIN||durationMs%MIN||endAt-startedAt!==durationMs)throw Error('Invalid focus duration');
 if(Object.hasOwn(value,'goal')&&(typeof value.goal!=='string'||value.goal.length>180))throw Error('Invalid focus goal');const clean={id:idValue(id),project:projectName(project),startedAt,endAt,durationMs,...(Object.hasOwn(value,'goal')?{goal:value.goal.trim()}:{})};
 if(complete){if(value.note!==null&&(typeof value.note!=='string'||value.note.length>2000))throw Error('Invalid progress note');return {...clean,completedAt:endAt,note:value.note}}
 return clean;
}
export const emptyFocus=()=>({projects:[],active:null,history:[]});
export function cleanFocus(value){
 if(!value||!Array.isArray(value.projects)||value.projects.length>MAX_PROJECTS||!Array.isArray(value.history)||value.history.length>MAX_SESSIONS)throw Error('Invalid focus workspace');
 const projects=value.projects.map(projectName),active=value.active===null?null:session(value.active),history=value.history.map(v=>session(v,true));
 if(new Set(projects).size!==projects.length||new Set([...history,...(active?[active]:[])].map(x=>x.id)).size!==history.length+(active?1:0)||history.filter(x=>x.note===null).length>1||(active&&history.some(x=>x.note===null)))throw Error('Invalid focus session state');
 if([...history,...(active?[active]:[])].some(x=>!projects.includes(x.project)))throw Error('Focus project missing');
 return {projects,active,history};
}
const focusOf=w=>w.focus===undefined?emptyFocus():cleanFocus(w.focus);
export const pendingFocus=w=>focusOf(w).history.find(x=>x.note===null)||null;
export function focusProjectNames(w){return [...new Set([...w.tasks.map(t=>t.project).filter(p=>p!=='All projects'),...focusOf(w).projects])]}
export function advanceFocus(w,now=Date.now()){
 const f=focusOf(w);if(!clock(now))throw Error('Invalid timer clock');
 if(!f.active||now<f.active.endAt)return w;
 const finished={...f.active,completedAt:f.active.endAt,note:null};
 return {...w,focus:cleanFocus({...f,active:null,history:[finished,...f.history]})}
}
export function startFocus(w,project,minutes,now=Date.now(),id=globalThis.crypto.randomUUID(),goal=''){
 w=advanceFocus(w,now);const f=focusOf(w);
 if(f.active)throw Error('A focus session is already running.');
 if(pendingFocus(w))throw Error('Save or skip the previous progress note first.');
 if(f.history.length>=MAX_SESSIONS)throw Error('Focus history is full. Export a backup before resetting the workspace.');
 if(!Number.isInteger(minutes)||minutes<1||minutes>480)throw Error('Choose 1–480 whole minutes.');
 project=projectName(project);const projects=f.projects.includes(project)?f.projects:[...f.projects,project];
 if(projects.length>MAX_PROJECTS)throw Error('Focus project limit reached.');
 if(typeof goal!=='string'||goal.length>180)throw Error('Goal must be at most 180 characters.');const durationMs=minutes*MIN;return {...w,focus:cleanFocus({...f,projects,active:{id,project,startedAt:now,endAt:now+durationMs,durationMs,...(goal.trim()?{goal:goal.trim()}:{})}})}
}
export function cancelFocus(w,now=Date.now()){
 const advanced=advanceFocus(w,now);if(advanced!==w)return advanced;
 const f=focusOf(w);return f.active?{...w,focus:{...f,active:null}}:w;
}
export function noteFocus(w,id,note){
 const f=focusOf(w),pending=f.history.find(x=>x.id===id&&x.note===null);
 if(!pending)throw Error('This session has already been recorded.');
 if(typeof note!=='string'||note.length>2000)throw Error('Progress note must be at most 2,000 characters.');
 return {...w,focus:cleanFocus({...f,history:f.history.map(x=>x.id===id?{...x,note:note.trim()}:x)})}
}
export function remainingFocus(w,now=Date.now()){const active=focusOf(w).active;return active?Math.max(0,active.endAt-now):0}
