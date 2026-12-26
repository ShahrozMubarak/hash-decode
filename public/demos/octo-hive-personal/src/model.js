import {cleanToolkit} from './toolkit-model.js';
import {cleanPlan} from './plan-model.js';
import {cleanFocus} from './focus-model.js';
export const VERSION=1;
export const STATUS=['Inbox','Planned','In progress','Completed'];
export const PRIORITIES=['Low','Normal','High'];
export const TOOLS=Object.freeze({'ChatGPT':'https://chatgpt.com/','Codex':'https://chatgpt.com/codex','Gemini':'https://gemini.google.com/','Claude':'https://claude.ai/','AI Studio':'https://aistudio.google.com/'});
const LIMIT=1000;
export const storageKey=demo=>'octo-hive-personal:v1:'+ (demo?'demo':'personal');
const text=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'';
export const safeUrl=v=>{if(typeof v!=='string'||!v.trim())return '';try{const u=new URL(v.trim());return u.protocol==='https:'&&!u.username&&!u.password&&u.href.length<=2048?u.href:'';}catch{return ''}};
const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v?v:'';
const id=()=>globalThis.crypto.randomUUID();
export function cleanTask(value,{strict=false}={}){
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid task');
 const title=text(value.title,180);if(!title)throw Error('Task title is required');
 const taskId=text(value.id,100)||id();
 const checklist=Array.isArray(value.checklist)?value.checklist.slice(0,80).map(c=>({text:text(c?.text,300),done:c?.done===true})).filter(c=>c.text):[];
 const tool=Object.hasOwn(TOOLS,value.tool)?value.tool:'ChatGPT';
 const link=safeUrl(value.conversation);const evidence=safeUrl(value.evidence);
 if((value.conversation&&!link)||(value.evidence&&!evidence))throw Error('Links must use HTTPS and cannot contain credentials');
 if(value.due&&!validDate(value.due))throw Error('Choose a valid date');
 if(Object.hasOwn(value,'archived')&&typeof value.archived!=='boolean')throw Error('Invalid archived state');if(value.archived&&value.status!=='Completed')throw Error('Only completed tasks can be archived');
 if(strict&&(!STATUS.includes(value.status)||!PRIORITIES.includes(value.priority)||typeof value.id!=='string'||!value.id.trim()))throw Error('Invalid task state');
 return {id:taskId,title,project:text(value.project,80)||'Personal',notes:text(value.notes,12000),status:STATUS.includes(value.status)?value.status:'Inbox',priority:PRIORITIES.includes(value.priority)?value.priority:'Normal',due:validDate(value.due),tool,conversation:link,evidence,checklist,...(Object.hasOwn(value,'archived')?{archived:value.archived}:{}),updatedAt:typeof value.updatedAt==='string'&&!isNaN(Date.parse(value.updatedAt))?value.updatedAt:new Date().toISOString()};
}
export const emptyWorkspace=()=>({version:VERSION,tasks:[]});
export function validateWorkspace(v){
 if(!v||v.version!==VERSION||!Array.isArray(v.tasks)||v.tasks.length>LIMIT)throw Error('Unsupported workspace file');
 const tasks=v.tasks.map(t=>cleanTask(t,{strict:true}));if(new Set(tasks.map(t=>t.id)).size!==tasks.length)throw Error('Duplicate task IDs');
 return {version:VERSION,tasks,...(Object.hasOwn(v,"focus")?{focus:cleanFocus(v.focus)}:{}),...(Object.hasOwn(v,"plan")?{plan:cleanPlan(v.plan)}:{}),...(Object.hasOwn(v,"toolkit")?{toolkit:cleanToolkit(v.toolkit)}:{})};
}
export function readWorkspace(storage,key,fallback){
 const raw=storage.getItem(key);
 if(raw===null)return {workspace:fallback(),raw:null};
 return {workspace:validateWorkspace(JSON.parse(raw)),raw};
}
export function saveWorkspace(storage,key,workspace){
 const next=validateWorkspace(workspace);storage.setItem(key,JSON.stringify(next));return next;
}
export function upsert(workspace,input){
 const task=cleanTask({...input,updatedAt:new Date().toISOString()});
 const found=workspace.tasks.some(t=>t.id===task.id);
 return validateWorkspace({...workspace,tasks:found?workspace.tasks.map(t=>t.id===task.id?task:t):[task,...workspace.tasks]});
}
export function removeTask(workspace,id){return {...workspace,tasks:workspace.tasks.filter(t=>t.id!==id)}}
export function setStatus(workspace,id,status){
 if(!STATUS.includes(status))throw Error('Invalid status');
 const task=workspace.tasks.find(t=>t.id===id);if(!task)throw Error('Task not found');if(task.archived)throw Error('Restore the archived task first.');
 return upsert(workspace,{...task,status});
}
export function todayLocal(date=new Date()){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')}
export function stats(tasks,today=todayLocal()){
 return {total:tasks.length,active:tasks.filter(t=>t.status==='In progress').length,completed:tasks.filter(t=>t.status==='Completed').length,due:tasks.filter(t=>t.status!=='Completed'&&t.due&&t.due<=today).length};
}
export function filterTasks(tasks,{project='All projects',status='All tasks',query='',today=todayLocal()}={}){
 const term=query.toLowerCase().trim();
 return tasks.filter(t=>(project==='All projects'||t.project===project)&&(status==='All tasks'||status==='Due'?(status!=='Due'||(t.status!=='Completed'&&t.due&&t.due<=today)):t.status===status)&&(!term||[t.title,t.project,t.notes].some(x=>x.toLowerCase().includes(term))));
}
export function makePrompt(t){
 const lines=['Task: '+t.title,'Project: '+t.project];
 if(t.notes)lines.push('Context and requirements:\n'+t.notes);
 if(t.due)lines.push('Due: '+t.due);
 if(t.checklist.length)lines.push('Checklist:\n'+t.checklist.map(c=>'- ['+(c.done?'x':' ')+'] '+c.text).join('\n'));
 lines.push('Explain your approach, complete the requested work where possible, and clearly distinguish verified results from anything still pending.');
 return lines.join('\n\n');
}
export function sampleWorkspace(){
 const seed=[
  {title:'Plan a weekend learning sprint',project:'Study',status:'Inbox',priority:'Normal',tool:'ChatGPT',notes:'Choose one topic, estimate time, and prepare three practice exercises.',checklist:[{text:'Pick a topic',done:false},{text:'Make a study outline',done:false}]},
  {title:'Draft the launch page copy',project:'Side project',status:'In progress',priority:'High',tool:'Claude',notes:'Write a concise page for a fictional habit tracker. Keep claims realistic.',checklist:[{text:'Define audience',done:true},{text:'Draft headline and CTA',done:false}]},
  {title:'Compare three budget travel options',project:'Personal',status:'Planned',priority:'Normal',tool:'Gemini',notes:'Compare fictional examples; check current prices before booking.',checklist:[{text:'Choose three possible destinations',done:false}]},
  {title:'Organize the project notes',project:'Side project',status:'Completed',priority:'Low',tool:'ChatGPT',notes:'Example of a manually marked completed task. No AI agent was run.',checklist:[{text:'Group notes by topic',done:true}]},
  {title:'Review a practice code exercise',project:'Study',status:'Planned',priority:'Normal',tool:'Codex',notes:'Use a small fictional exercise, test locally, and record an actual result link.',checklist:[]}
 ];
 return {version:VERSION,tasks:seed.map((t,i)=>cleanTask({...t,id:'sample-'+(i+1),due:'',updatedAt:'2026-01-01T00:00:00.000Z'}))};
}
