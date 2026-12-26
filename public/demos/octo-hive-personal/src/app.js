import {createFocusController} from './focus-ui.js';
import {focusProjectNames} from './focus-model.js';
import {STATUS,PRIORITIES,TOOLS,storageKey,emptyWorkspace,readWorkspace,saveWorkspace,validateWorkspace,upsert,removeTask,setStatus,stats,filterTasks,makePrompt,sampleWorkspace,todayLocal,safeUrl} from './model.js';
const $=id=>document.getElementById(id);
const demo=document.documentElement.dataset.demoOnly==='true'||new URL(location.href).searchParams.get('demo')==='1';
const homeLink=document.querySelector('.brand');if(homeLink&&demo)homeLink.href='./index.html?demo=1';
const gameLink=document.getElementById('hiveGameEntry');if(gameLink&&demo)gameLink.href='./game.html?demo=1';
const planLink=document.getElementById('hivePlanEntry');if(planLink&&demo)planLink.href='./plan.html?demo=1';
const kitLink=document.getElementById('hiveKitEntry');if(kitLink&&demo)kitLink.href='./tools.html?demo=1';
const key=storageKey(demo);
let workspace=emptyWorkspace(),storage=null,blocked=false,backupRaw=null;
let project='All projects',status='All tasks',query='',editChecklist=[],lastFocus=null;
let toastTimer=0,confirmAction=null;
const form=$('taskForm'),editor=$('taskDialog'),settings=$('settingsDialog'),confirmDialog=$('confirmDialog');
const field=name=>form.elements.namedItem(name);
function toast(message){clearTimeout(toastTimer);$('toast').textContent=message;$('toast').classList.add('show');toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2600)}
function storageIssue(message){blocked=true;$('storageAlert').hidden=false;$('storageAlert').textContent=message}
try{
 storage=localStorage;
 const loaded=readWorkspace(storage,key,demo?sampleWorkspace:emptyWorkspace);
 workspace=loaded.workspace;
 if(loaded.raw===null&&demo)workspace=saveWorkspace(storage,key,workspace);
}catch{
 try{backupRaw=storage?.getItem(key)??null}catch{}
 storageIssue('Local data could not be read. No existing data was overwritten. Use Workspace settings to export the unreadable backup or explicitly reset/import a validated workspace.');
}
function commit(next,message,{replace=false}={}){
 if(blocked&&!replace){toast('Not saved. Resolve local storage in Workspace settings.');return false}
 try{
  if(!storage)storage=localStorage;
  workspace=saveWorkspace(storage,key,next);
  blocked=false;backupRaw=null;$('storageAlert').hidden=true;
  render();if(message){const label=['Focus timer started','Focus session complete','Progress saved'].includes(message)?message:message==='Task saved'||message==='Added to inbox'?'Task saved':'Workspace updated';window.dispatchEvent(new CustomEvent('hive-status',{detail:label}));}return true;
 }catch{storageIssue('Changes were not saved. Browser storage is unavailable or full. Your previous saved workspace has not been replaced.');return false}
}
function el(tag,cls='',text=''){const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e}
function options(select,values,selected){select.replaceChildren(...values.map(v=>{const o=el('option','',v);o.value=v;o.selected=v===selected;return o}))}
function navButton(label,count,selected,action,isProject=false){
 const b=el('button','nav-button');b.type='button';b.setAttribute('aria-current',String(selected));
 if(isProject)b.append(el('span','project-dot'));
 b.append(el('span','',label),el('span','count',String(count)));b.addEventListener('click',action);return b;
}
function selectStatus(v){status=v;render()}function selectProject(v){project=v;render()}
function render(){
 const all=workspace.tasks.filter(t=>!t.archived);focusController?.render();const counts=stats(all);$('statTotal').textContent=counts.total;$('statActive').textContent=counts.active;$('statDone').textContent=counts.completed;
 const projects=['All projects',...focusProjectNames(workspace)];if(!projects.includes(project))project='All projects';
 const statusNames=['All tasks','Inbox','Planned','In progress','Due','Completed'];
 $('statusNav').replaceChildren(...statusNames.map(s=>navButton(s,s==='All tasks'?all.length:s==='Due'?counts.due:all.filter(t=>t.status===s).length,status===s,()=>selectStatus(s))));
 $('projectNav').replaceChildren(...projects.map(p=>navButton(p,p==='All projects'?all.length:all.filter(t=>t.project===p).length,project===p,()=>selectProject(p),true)));
 options($('mobileStatus'),statusNames,status);options($('mobileProject'),projects,project);
 $('modeLabel').textContent=demo?'Fictional demo workspace':'Personal workspace';
 $('demoNote').hidden=!demo;
 $('greeting').textContent='All tasks';
 $('viewHeading').textContent=project==='All projects'?status:project+(status==='All tasks'?'':' / '+status);
 const visible=filterTasks(all,{project,status,query});$('viewCount').textContent=visible.length+' '+(visible.length===1?'task':'tasks')+(demo?' · Example data':'');
 const target=$('tasks');target.replaceChildren();
 if(!visible.length){
  const empty=el('div','empty');empty.append(el('h3','',query?'No matching tasks':all.length?'Nothing in this view':'Make a place for your work'),el('p','',query?'Try a different search.':all.length?'Choose another project or status.':'Add your first task or load a fictional sample in settings.'));
  const b=el('button','primary',all.length?'Clear filters':'New task');b.type='button';b.addEventListener('click',()=>{if(all.length){query='';$('search').value='';project='All projects';status='All tasks';render()}else openEditor()});empty.append(b);target.append(empty);return;
 }
 for(const group of STATUS){const tasks=visible.filter(t=>t.status===group);if(!tasks.length)continue;
  const section=el('section','group');section.dataset.group=group;const h=el('h3');h.append(el('span'),document.createTextNode(group+' ('+tasks.length+')'));section.append(h);
  tasks.sort((a,b)=>(a.priority==='High'?0:1)-(b.priority==='High'?0:1)||String(b.updatedAt).localeCompare(a.updatedAt));
  for(const task of tasks)section.append(taskCard(task));target.append(section);
 }
}
function taskCard(t){
 const card=el('article','task-card');card.dataset.status=t.status;
 const complete=el('button','status-toggle',t.status==='Completed'?'✓':'');complete.type='button';complete.setAttribute('aria-label',(t.status==='Completed'?'Reopen ':'Complete ')+t.title);
 complete.addEventListener('click',()=>{const next=t.status==='Completed'?'Inbox':'Completed';if(commit(setStatus(workspace,t.id,next),next==='Completed'?'Marked completed':'Moved to inbox'))$('tasks').querySelector('button')?.focus()});
 const edit=el('button','task-edit');edit.type='button';edit.setAttribute('aria-label','Edit '+t.title);edit.append(el('span','task-name',t.title));
 const meta=el('span','task-meta');meta.append(el('span','',t.project),el('span','tool',t.tool));
 if(t.priority==='High')meta.append(el('span','high','High priority'));if(t.due)meta.append(el('span',t.status!=='Completed'&&t.due<todayLocal()?'overdue':'',t.due));
 if(t.evidence)meta.append(el('span','','Result attached'));edit.append(meta);edit.addEventListener('click',()=>openEditor(t));
 const more=el('div','task-more');if(t.checklist.length)more.append(el('span','progress',t.checklist.filter(c=>c.done).length+'/'+t.checklist.length));
 const arrow=el('button','open-edit','›');arrow.type='button';arrow.setAttribute('aria-label','Open '+t.title);arrow.addEventListener('click',()=>openEditor(t));more.append(arrow);card.append(complete,edit,more);return card;
}
function openEditor(t){
 lastFocus=document.activeElement;form.reset();$('taskError').textContent='';$('taskDialogTitle').textContent=t?'Edit task':'New task';
 options(field('status'),STATUS,t?.status??'Inbox');options(field('priority'),PRIORITIES,t?.priority??'Normal');options(field('tool'),Object.keys(TOOLS),t?.tool??'ChatGPT');
 field('id').value=t?.id??'';field('title').value=t?.title??'';field('project').value=t?.project??(project==='All projects'?'Personal':project);field('notes').value=t?.notes??'';field('due').value=t?.due??'';field('conversation').value=t?.conversation??'';field('evidence').value=t?.evidence??'';
 $('projects').replaceChildren(...focusProjectNames(workspace).map(p=>{const o=el('option');o.value=p;return o}));
 editChecklist=(t?.checklist??[]).map(c=>({...c}));renderChecks();$('deleteTask').hidden=!t;editor.showModal();field('title').focus();
}
function renderChecks(){
 const target=$('checkRows');target.replaceChildren();
 editChecklist.forEach((c,i)=>{
  const row=el('div','check-row'),check=el('input');check.type='checkbox';check.checked=c.done;check.setAttribute('aria-label','Complete checklist step '+(i+1));check.addEventListener('change',()=>{editChecklist[i].done=check.checked});
  const input=el('input');input.value=c.text;input.maxLength=300;input.setAttribute('aria-label','Checklist step '+(i+1));input.addEventListener('input',()=>{editChecklist[i].text=input.value});
  const remove=el('button','','×');remove.type='button';remove.setAttribute('aria-label','Remove checklist step '+(i+1));remove.addEventListener('click',()=>{editChecklist.splice(i,1);renderChecks();$('newCheck').focus()});row.append(check,input,remove);target.append(row)
 });
}
function addCheck(){const value=$('newCheck').value.trim();if(!value||editChecklist.length>=80)return;editChecklist.push({text:value,done:false});$('newCheck').value='';renderChecks();$('newCheck').focus()}
function draft(){return {id:field('id').value||undefined,title:field('title').value,project:field('project').value,status:field('status').value,priority:field('priority').value,due:field('due').value,tool:field('tool').value,notes:field('notes').value,conversation:field('conversation').value,evidence:field('evidence').value,checklist:editChecklist}}
function ask(title,description,action){confirmAction=action;$('confirmTitle').textContent=title;$('confirmText').textContent=description;confirmDialog.showModal();$('cancelConfirm').focus()}
function download(value,name){const blob=new Blob([typeof value==='string'?value:JSON.stringify(value,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function openLink(url){const safe=safeUrl(url);if(!safe){toast('Enter a valid HTTPS link first.');return}window.open(safe,'_blank','noopener,noreferrer')}
$('newTask').addEventListener('click',()=>openEditor());$('quickAdd').addEventListener('submit',e=>{e.preventDefault();const input=e.currentTarget.elements.title;try{if(commit(upsert(workspace,{title:input.value,project:project==='All projects'?'Personal':project,status:'Inbox',priority:'Normal'}),'Added to inbox')){input.value='';status='Inbox';render();input.focus()}}catch(err){toast(err.message)}});
$('search').addEventListener('input',e=>{query=e.target.value;render()});
$('mobileStatus').addEventListener('change',e=>selectStatus(e.target.value));$('mobileProject').addEventListener('change',e=>selectProject(e.target.value));
$('addCheck').addEventListener('click',addCheck);$('newCheck').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addCheck()}});
form.addEventListener('submit',e=>{e.preventDefault();$('taskError').textContent='';try{if(commit(upsert(workspace,draft()),'Task saved'))editor.close();else $('taskError').textContent='Saving failed. Your edits remain here.'}catch(err){$('taskError').textContent=err.message}});
$('deleteTask').addEventListener('click',()=>ask('Delete this task?','This removes only this local task. Export a backup first if you want to retain it.',()=>{if(commit(removeTask(workspace,field('id').value),'Task deleted'))editor.close()}));
$('copyPrompt').addEventListener('click',async()=>{const t=draft();if(!t.title.trim()){toast('Add a task title first');field('title').focus();return}const prompt=makePrompt(t);try{await navigator.clipboard.writeText(prompt);toast('Prompt copied. Paste it into your chosen AI.') }catch{const box=el('textarea');box.readOnly=true;box.value=prompt;box.setAttribute('aria-label','Task prompt to copy');$('copyPrompt').closest('.ai-block').append(box);box.focus();box.select();toast('Select and copy the prompt manually.')}});
$('openTool').addEventListener('click',()=>openLink(TOOLS[field('tool').value]));
for(const [name,title] of [['conversation','Open conversation ↗'],['evidence','Open result ↗']]){const b=el('button','secondary',title);b.type='button';field(name).parentElement.append(b);b.addEventListener('click',()=>openLink(field(name).value))}
$('settings').addEventListener('click',()=>{lastFocus=document.activeElement;$('settingsError').textContent='';settings.showModal()});
$('exportData').addEventListener('click',()=>{download(blocked&&backupRaw!==null?backupRaw:workspace,'octo-hive-'+(blocked?'recovery':demo?'sample':'backup')+'.json');toast('Backup exported')});
$('importData').addEventListener('click',()=>$('importFile').click());
$('importFile').addEventListener('change',async e=>{
 const file=e.target.files?.[0];e.target.value='';if(!file)return;$('settingsError').textContent='';
 try{if(file.size>12_000_000)throw Error('Backup is too large');const next=validateWorkspace(JSON.parse(await file.text()));ask('Replace this workspace?','Import '+next.tasks.length+' validated tasks and '+(next.focus?.history.length??0)+' recorded focus sessions. This replaces the current local workspace, including routines, archived tasks, daily pins and any running timer. Export a backup first if needed.',()=>commit(next,'Workspace imported',{replace:true}))}catch(err){$('settingsError').textContent='Import rejected: '+err.message}
});
$('loadSample').addEventListener('click',()=>ask('Load fictional sample?','This replaces the current tasks, routines, daily pins and focus sessions with five example tasks. No AI agents run.',()=>commit(sampleWorkspace(),'Sample loaded',{replace:true})));
$('resetData').addEventListener('click',()=>ask('Reset workspace?','All tasks, routines, daily pins and focus sessions in this '+(demo?'demo':'personal')+' workspace will be removed from this browser. Export a backup first if needed.',()=>{if(commit(emptyWorkspace(),'Workspace reset',{replace:true})){project='All projects';status='All tasks';query='';$('search').value='';render()}}));
$('cancelConfirm').addEventListener('click',()=>confirmDialog.close());$('yesConfirm').addEventListener('click',()=>{const fn=confirmAction;confirmDialog.close();fn?.()});confirmDialog.addEventListener('close',()=>{confirmAction=null});
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
for(const dialog of [editor,settings])dialog.addEventListener('close',()=>{if(lastFocus?.isConnected)lastFocus.focus();else $('newTask').focus()});
const focusController=createFocusController({getWorkspace:()=>workspace,readLatest:()=>{if(blocked)return null;try{workspace=readWorkspace(storage,key,demo?sampleWorkspace:emptyWorkspace).workspace;return workspace}catch{storageIssue('Local data could not be read. Focus changes were not saved.');return null}},commit,ask,toast,allDialogs:()=>[editor,settings,confirmDialog,$('focusDialog')]});
window.addEventListener('storage',e=>{if(e.key!==key)return;try{workspace=readWorkspace(storage,key,emptyWorkspace).workspace;render();toast('Workspace updated in another tab')}catch{storageIssue('Another tab changed this workspace to unreadable data. Export or reload before editing.')}});
render();focusController.tick();
