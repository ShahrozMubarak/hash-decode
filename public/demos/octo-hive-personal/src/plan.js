import {advanceFocus} from './focus-model.js';
import {storageKey,emptyWorkspace,sampleWorkspace,readWorkspace,saveWorkspace,setStatus} from './model.js';
import {localDay,dailyOverview,focusReview,hiveActivity,pinTask,unpinTask,captureToday,nextAction} from './plan-model.js';
const $=id=>document.getElementById(id),demo=document.documentElement.dataset.demoOnly==='true'||new URL(location.href).searchParams.get('demo')==='1',key=storageKey(demo);
$('backWorkspace').href='./workspace.html'+(demo?'?demo=1':'');
$('planKitLink').href='./tools.html'+(demo?'?demo=1':'');$('planMode').textContent=demo?'Fictional demo · stored locally':'Your workspace · stored locally';
let storage,w=emptyWorkspace(),blocked=false,lastDay='';
const el=(tag,cls='',text='')=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n};
function alert(message){$('planError').textContent=message;$('planError').hidden=!message}
function current(){if(!storage)storage=localStorage;return readWorkspace(storage,key,demo?sampleWorkspace:emptyWorkspace).workspace}
function load(){try{w=current();blocked=false;alert('')}catch{blocked=true;alert('Local workspace could not be read. No data was changed. Return to Workspace settings to recover it.')}render()}
function change(fn){if(blocked)return;try{w=saveWorkspace(storage,key,fn(current(),localDay()));alert('');render();window.dispatchEvent(new CustomEvent('hive-status',{detail:'Plan saved'}));return true}catch(err){alert(err.message||'Changes were not saved.')} }
function listTasks(target,tasks,empty,pinned=false){
 const node=$(target);node.replaceChildren();
 if(!tasks.length){node.append(el('p','plan-empty',empty));return}
 for(const t of tasks){
  const row=el('article','plan-task');const body=el('div','plan-task-copy');body.append(el('strong','',t.title));const meta=el('div','plan-meta');meta.append(el('span','',t.project),el('span','priority-'+t.priority.toLowerCase(),t.priority+' priority'));if(t.due)meta.append(el('span','',t.due));if(t.status==='Completed')meta.append(el('span','plan-completed','Completed'));body.append(meta);row.append(body);
  const actions=el('div','plan-row-actions');
  if(pinned){const b=el('button','plan-button subtle','Remove pin');b.type='button';b.disabled=blocked;b.setAttribute('aria-label','Remove pin for '+t.title);b.addEventListener('click',()=>change((next,day)=>unpinTask(next,t.id,day)));actions.append(b)}
  else if(dailyOverview(w,localDay()).eligible.some(x=>x.id===t.id)){const b=el('button','plan-button subtle','Pin');b.type='button';b.disabled=blocked||dailyOverview(w,localDay()).pinned.length>=3;b.setAttribute('aria-label','Pin '+t.title);b.addEventListener('click',()=>change((next,day)=>pinTask(next,t.id,day)));actions.append(b)}
  const complete=el('button','plan-button',t.status==='Completed'?'Reopen':'Complete');complete.type='button';complete.disabled=blocked;complete.setAttribute('aria-label',(t.status==='Completed'?'Reopen ':'Complete ')+t.title);complete.addEventListener('click',()=>change(next=>setStatus(next,t.id,t.status==='Completed'?'Inbox':'Completed')));actions.append(complete);row.append(actions);node.append(row);
 }
}
function render(){
 const day=localDay();lastDay=day;renderActivity();const dayView=dailyOverview(w,day),review=focusReview(w,day);
 $('planDate').textContent=new Intl.DateTimeFormat(undefined,{weekday:'long',month:'long',day:'numeric',year:'numeric'}).format(new Date());
 $('pinnedCount').textContent=dayView.pinned.length+' / 3';
 listTasks('pins',dayView.pinned,'No must-dos pinned yet. Add up to three active tasks.',true);
 listTasks('overdue',dayView.overdue,'No overdue active tasks.');
 listTasks('today',dayView.today,'No active tasks due today.');
 listTasks('upcoming',dayView.upcoming,'No active tasks due in the next seven days.');
 const picker=$('pinChoice');picker.replaceChildren();const placeholder=el('option','','Choose any active task');placeholder.value='';picker.append(placeholder);for(const t of dayView.eligible){const o=el('option','',t.title+' · '+t.project);o.value=t.id;picker.append(o)}$('todayTask').disabled=blocked;$('todayCapture').querySelector('button').disabled=blocked;picker.disabled=blocked||!dayView.eligible.length||dayView.pinned.length>=3;$('pinSubmit').disabled=picker.disabled;
 $('reviewMinutes').textContent=review.minutes+' min';$('reviewSessions').textContent=String(review.count);$('reviewDates').textContent=review.from+' to '+review.day+' (local dates)';
 const projects=$('reviewProjects');projects.replaceChildren();if(!review.projects.length)projects.append(el('p','plan-empty','No completed focus sessions in this period.'));for(const p of review.projects){const row=el('div','review-project');row.append(el('strong','',p.project),el('span','',p.minutes+' min · '+p.count+' '+(p.count===1?'session':'sessions')));projects.append(row)}
 const notes=$('reviewNotes');notes.replaceChildren();if(!review.notes.length)notes.append(el('p','plan-empty','No saved progress notes yet.'));for(const n of review.notes){const row=el('article','review-note');row.append(el('strong','',n.project),el('span','',new Date(n.completedAt).toLocaleString()),el('p','',(n.goal?'Goal: '+n.goal+' · ':'')+n.note));notes.append(row)}
}
let attemptedExpiry=null;
function renderActivity(){
 const activity=hiveActivity(w),next=nextAction(w);
 $('nextHeading').textContent=next.title;$('nextDescription').textContent=next.description;$('nextAction').textContent=next.label;
 $('nextAction').href=next.target==='focus'?'./workspace.html'+(demo?'?demo=1':'')+'#focusHeading':next.target==='pin'?'#pinChoice':next.target==='review'?'#reviewDetails':'#todayTask';
 for(const [kind,state] of Object.entries(activity)){const node=$('activity-'+kind);node.textContent=state.text;node.closest('.activity-bee').dataset.active=String(state.active)}
 $('activityFocusLink').textContent=activity.review.text==='Progress note due'?'Open workspace to add progress note ↗':'Open focus timer ↗';
 $('activityFocusLink').href='./workspace.html'+(demo?'?demo=1':'')+'#focusHeading';
}
function tickActivity(){const active=w.focus?.active;if(active&&!blocked&&active.endAt<=Date.now()&&attemptedExpiry!==active.id){attemptedExpiry=active.id;change(next=>advanceFocus(next));}renderActivity()}
setInterval(tickActivity,1000);
$('todayCapture').addEventListener('submit',e=>{e.preventDefault();const input=$('todayTask');if(change((next,day)=>captureToday(next,input.value,day))){input.value='';input.focus()}});
$('nextAction').addEventListener('click',()=>{if($('nextAction').hash==='#reviewDetails')$('reviewDetails').open=true;});
$('pinForm').addEventListener('submit',e=>{e.preventDefault();if($('pinChoice').value)change((next,day)=>pinTask(next,$('pinChoice').value,day))});
window.addEventListener('storage',e=>{if(e.key===key)load()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});setInterval(()=>{if(localDay()!==lastDay)load()},30000);load();
