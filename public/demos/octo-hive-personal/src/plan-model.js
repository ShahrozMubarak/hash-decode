import {upsert} from './model.js';
// Calendar-day planning and review; no provider, calendar or AI calls.
export function localDay(date=new Date()){if(!(date instanceof Date)||isNaN(date))throw Error('Invalid date');return [String(date.getFullYear()).padStart(4,'0'),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')}
function validDay(s){return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s}
export function dayOffset(day,offset){if(!validDay(day)||!Number.isInteger(offset))throw Error('Invalid calendar day');const date=new Date(day+'T00:00:00Z');date.setUTCDate(date.getUTCDate()+offset);return date.toISOString().slice(0,10)}
export function cleanPlan(value){if(!value||!validDay(value.date)||!Array.isArray(value.pins)||value.pins.length>3||value.pins.some(id=>typeof id!=='string'||!id.trim()||id.length>100)||new Set(value.pins).size!==value.pins.length)throw Error('Invalid daily plan');return {date:value.date,pins:[...value.pins]}}
export function pinsFor(w,day){if(!validDay(day))throw Error('Invalid day');const plan=w.plan===undefined?{date:day,pins:[]}:cleanPlan(w.plan);return plan.date===day?plan.pins.filter(id=>w.tasks.some(t=>t.id===id&&!t.archived)):[]}
const priorityRank={High:0,Normal:1,Low:2};
const order=(a,b)=>priorityRank[a.priority]-priorityRank[b.priority]||(a.due||'9999-99-99').localeCompare(b.due||'9999-99-99')||a.title.localeCompare(b.title);
export function pinTask(w,id,day){const task=w.tasks.find(t=>t.id===id);if(!task||task.archived||task.status==='Completed')throw Error('Choose an active task.');const pins=pinsFor(w,day);if(pins.includes(id))return w;if(pins.length===3)throw Error('Your top three are full. Remove one first.');return {...w,plan:cleanPlan({date:day,pins:[...pins,id]})}}
export function unpinTask(w,id,day){const pins=pinsFor(w,day);return {...w,plan:cleanPlan({date:day,pins:pins.filter(x=>x!==id)})}}
export function dailyOverview(w,day=localDay()){
 if(!validDay(day))throw Error('Invalid day');const active=w.tasks.filter(t=>!t.archived&&t.status!=='Completed').sort(order),end=dayOffset(day,7),ids=pinsFor(w,day);
 return {day,end,today:active.filter(t=>t.due===day),overdue:active.filter(t=>t.due&&t.due<day),upcoming:active.filter(t=>t.due>day&&t.due<=end).sort((a,b)=>a.due.localeCompare(b.due)||order(a,b)),pinned:ids.map(id=>w.tasks.find(t=>t.id===id)),eligible:active.filter(t=>!ids.includes(t.id))};
}
export function focusReview(w,day=localDay()){
 if(!validDay(day))throw Error('Invalid day');const from=dayOffset(day,-6),history=w.focus?.history||[];
 const sessions=history.filter(s=>{const d=localDay(new Date(s.completedAt));return d>=from&&d<=day});
 const projects=new Map();for(const s of sessions){const p=projects.get(s.project)||{project:s.project,minutes:0,count:0};p.minutes+=s.durationMs/60000;p.count++;projects.set(s.project,p)}
 const rows=[...projects.values()].sort((a,b)=>b.minutes-a.minutes||a.project.localeCompare(b.project));
 const notes=history.filter(s=>typeof s.note==='string'&&s.note.trim()&&localDay(new Date(s.completedAt))<=day).sort((a,b)=>b.completedAt-a.completedAt).slice(0,5);
 return {from,day,minutes:rows.reduce((n,p)=>n+p.minutes,0),count:sessions.length,projects:rows,notes};
}

// Bees visualize actual local state. No simulated AI agent status.
export function hiveActivity(w,now=Date.now()){
 const day=localDay(new Date(now)),pinned=pinsFor(w,day).length,active=w.focus?.active,history=w.focus?.history||[];
 const remaining=active?Math.max(0,active.endAt-now):0,pending=history.some(s=>s.note===null)||!!(active&&!remaining),reviewed=history.filter(s=>s.note!==null&&localDay(new Date(s.completedAt))===day).length;
 return {planning:{active:pinned>0,text:pinned?pinned+' / 3 tasks pinned':'Ready to plan'},focus:{active:remaining>0,text:remaining>0?Math.ceil(remaining/60000)+' min left · '+active.project:active?'Timer ended · open workspace':'No timer running'},review:{active:pending||reviewed>0,text:pending?'Progress note due':reviewed?reviewed+' '+(reviewed===1?'session':'sessions')+' reviewed today':'No review yet'}};
}

export function captureToday(w,title,day=localDay()){
 const next=upsert(w,{title,project:'Personal',due:day,status:'Planned',priority:'Normal'});
 return pinsFor(w,day).length<3?pinTask(next,next.tasks[0].id,day):next;
}
export function nextAction(w,now=Date.now()){
 const day=localDay(new Date(now)),view=dailyOverview(w,day),active=w.focus?.active;
 if(active&&active.endAt>now)return {title:'Keep focusing',description:'Your focus timer is running.',label:'View timer',target:'focus'};
 if(active||w.focus?.history?.some(s=>s.note===null))return {title:'Review your focus',description:'Write a short note about what you got done.',label:'Add progress note',target:'focus'};
 if(!view.pinned.some(t=>t.status!=='Completed')&&view.pinned.length<3){if(view.eligible.length)return {title:'Choose what matters',description:'Pick an existing task for today, or add a new one.',label:'Choose task',target:'pin'};return {title:'Make a plan',description:'Add a task you want to get done today.',label:'Add a task',target:'capture'}}
 if(view.pinned.some(t=>t.status!=='Completed'))return {title:'Time to focus',description:'Your priorities are ready. Start a short focus session.',label:'Start focus',target:'focus'};
 return {title:'Your priorities are complete',description:'Great work. Review your focus or make another task.',label:'Review focus',target:'review'};
}
