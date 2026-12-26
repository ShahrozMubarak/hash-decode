import {isValidDate,addDays,getWeekdayISO,makeOccurrenceId,buildMonthGrid,formatDate} from './productivity-dates.mjs';
import {upsert} from './model.js';
import {focusReview,localDay} from './plan-model.js';
const txt=(v,max,label)=>{if(typeof v!=='string'||!v.trim()||v.trim().length>max)throw Error(label+' is required and must be at most '+max+' characters.');return v.trim()};
function project(v){const p=txt(v,80,'Project');if(p==='All projects')throw Error('Choose another project name.');return p}
function cleanRoutine(r){if(!r||typeof r!=='object'||!isValidDate(r.createdOn)||!(r.weekday===null||Number.isInteger(r.weekday)&&r.weekday>=0&&r.weekday<=6)||!Array.isArray(r.steps)||r.steps.length>12)throw Error('Invalid routine template');return {id:txt(r.id,60,'Routine ID'),title:txt(r.title,180,'Routine title'),project:project(r.project),weekday:r.weekday,createdOn:r.createdOn,steps:r.steps.map(s=>txt(s,300,'Checklist step'))}}
export function cleanToolkit(v){if(!v||!Array.isArray(v.routines)||v.routines.length>80)throw Error('Invalid productivity toolkit');const routines=v.routines.map(cleanRoutine);if(new Set(routines.map(r=>r.id)).size!==routines.length)throw Error('Duplicate routine template');return {routines}}
export const routinesOf=w=>w.toolkit?cleanToolkit(w.toolkit).routines:[];
export function addRoutine(w,input,day=localDay(),id=globalThis.crypto.randomUUID()){
 const routines=routinesOf(w),r=cleanRoutine({...input,id,createdOn:day});
 if(routines.some(x=>x.id===id)||routines.length>=80)throw Error('Routine limit reached. Export a backup or remove an unused template.');return {...w,toolkit:cleanToolkit({routines:[r,...routines]})};
}
export function removeRoutine(w,id){return {...w,toolkit:cleanToolkit({routines:routinesOf(w).filter(r=>r.id!==id)})}}
export function occurrenceInfo(w,r,day=localDay()){
 if(!isValidDate(day)||day<r.createdOn)return null;
 let date=day;if(r.weekday!==null){const target=r.weekday===0?7:r.weekday;date=addDays(day,-((getWeekdayISO(day)-target+7)%7));if(date<r.createdOn)return null}
 const id=makeOccurrenceId(r.id,date),created=w.tasks.some(t=>t.id===id),openOlder=w.tasks.some(t=>t.id.startsWith(r.id+'::')&&t.status!=='Completed'&&!t.archived&&isValidDate(t.id.slice(r.id.length+2))&&t.id.slice(r.id.length+2)<date);
 return {id,date,created,blocked:!created&&openOlder}
}
export function createOccurrence(w,id,day=localDay()){
 const r=routinesOf(w).find(x=>x.id===id);if(!r)throw Error('Routine not found.');const o=occurrenceInfo(w,r,day);if(!o)throw Error('No scheduled occurrence due.');
 if(o.created)throw Error('This occurrence already has a task.');if(o.blocked)throw Error('Finish the previous open occurrence before creating another.');
 return upsert(w,{id:o.id,title:r.title,project:r.project,due:o.date,priority:'Normal',status:'Inbox',checklist:r.steps.map(text=>({text,done:false}))});
}
export function archiveTask(w,id){const t=w.tasks.find(x=>x.id===id);if(!t||t.status!=='Completed'||t.archived)throw Error('Choose a completed, unarchived task.');return {...w,tasks:w.tasks.map(t=>t.id===id?{...t,archived:true}:t)}}
export function restoreTask(w,id){const t=w.tasks.find(x=>x.id===id);if(!t||!t.archived)throw Error('Archived task not found.');return {...w,tasks:w.tasks.map(t=>t.id===id?{...t,archived:false}:t)}}
export function projectProgress(w,day=localDay()){
 const focus=focusReview(w,day),names=[...new Set([...w.tasks.map(t=>t.project),...(w.focus?.projects||[])])];
 return names.map(project=>{const rows=w.tasks.filter(t=>t.project===project),completed=rows.filter(t=>t.status==='Completed').length;return {project,total:rows.length,completed,archived:rows.filter(t=>t.archived).length,minutes:focus.projects.find(p=>p.project===project)?.minutes||0,nextDue:rows.filter(t=>!t.archived&&t.status!=='Completed'&&t.due).map(t=>t.due).sort()[0]||''}}).sort((a,b)=>a.project.localeCompare(b.project));
}
export function calendarTasks(w,month,day=localDay()){
 if(!isValidDate(month+'-01'))throw Error('Invalid month');const [year,num]=month.split('-').map(Number);
 return buildMonthGrid(year,num,w.tasks.filter(t=>t.due&&!t.archived).map(t=>({...t,dueDate:t.due})),day).flat().map(c=>c.inCurrentMonth?{date:c.date,tasks:c.tasks}: {date:null,tasks:[]});
}
export function shiftMonth(month,delta){if(!isValidDate(month+'-01')||!Number.isInteger(delta))throw Error('Invalid month');const [y,m]=month.split('-').map(Number),n=y*12+m-1+delta;return formatDate(Math.floor(n/12),((n%12)+12)%12+1,1).slice(0,7)}
export function exportReview(w,day=localDay()){
 const r=focusReview(w,day),rows=projectProgress(w,day),line=s=>String(s).replace(/[\r\n]+/g,' ').trim();
 return ['# Octo Hive review','Local date: '+day,'','## Last 7 days: '+r.minutes+' focus minutes, '+r.count+' completed sessions',...r.projects.map(p=>'- '+line(p.project)+': '+p.minutes+' min / '+p.count+' sessions'),'','## Project task progress',...rows.map(p=>'- '+line(p.project)+': '+p.completed+'/'+p.total+' completed ('+p.archived+' archived)'),'','## Recent saved progress notes',...r.notes.map(n=>'- '+line(n.project)+' — '+line(n.note)),'','Recorded from this local workspace; no AI activity is implied.'].join('\n')+'\n';
}
