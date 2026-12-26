import {advanceFocus,cancelFocus,emptyFocus,focusProjectNames,noteFocus,pendingFocus,remainingFocus,startFocus} from './focus-model.js';
export function createFocusController({getWorkspace,readLatest,commit,ask,allDialogs}){
 const $=id=>document.getElementById(id), form=$('focusForm'), dialog=$('focusDialog'), noteForm=$('focusNoteForm');
 let asked=null, processing=false, lastFocus=null;
 const focusOf=w=>w.focus||emptyFocus();
 const display=ms=>{const seconds=Math.ceil(ms/1000),hours=Math.floor(seconds/3600),mins=Math.floor(seconds/60)%60,secs=seconds%60;return hours>0?String(hours).padStart(2,'0')+':'+String(mins).padStart(2,'0')+':'+String(secs).padStart(2,'0'):String(mins).padStart(2,'0')+':'+String(secs).padStart(2,'0')};
 function render(){
  const w=getWorkspace(),f=focusOf(w),active=f.active,pending=pendingFocus(w);
  $('focusProjects').replaceChildren(...focusProjectNames(w).map(p=>{const option=document.createElement('option');option.value=p;return option}));
  if(!form.elements.project.value&&focusProjectNames(w).length)form.elements.project.value=focusProjectNames(w)[0];
  $('focusStart').disabled=!!active||!!pending;form.elements.project.disabled=!!active;form.elements.minutes.disabled=!!active;form.elements.goal.disabled=!!active;
  $('focusCancel').hidden=!active;$('focusResumeNote').hidden=!pending;
  $('focusClock').textContent=active?display(remainingFocus(w)):pending?'00:00':'—:—';
  $('focusState').textContent=active?'Focusing on '+active.project:pending?'Session ended · add your progress note':'Choose or create a project and set your time.';
  const list=$('focusHistory');list.replaceChildren(...f.history.slice(0,8).map(x=>{
   const row=document.createElement('li'),head=document.createElement('strong'),detail=document.createElement('span'),note=document.createElement('p');
   head.textContent=x.project;detail.textContent=(x.durationMs/60000)+' min · '+new Date(x.completedAt).toLocaleString();note.textContent=(x.goal?'Goal: '+x.goal+' · ':'')+(x.note===null?'Progress note pending':x.note||'No comment added');row.append(head,detail,note);return row;
  }));
  $('focusHistoryPanel').hidden=!f.history.length;
 }
 function openNote(force=false){
  const pending=pendingFocus(getWorkspace());
  if(!pending||dialog.open||allDialogs().some(d=>d!==dialog&&d.open)||document.hidden||(!force&&asked===pending.id))return;
  asked=pending.id;lastFocus=document.activeElement;noteForm.reset();$('focusNoteId').value=pending.id;$('focusNoteProject').textContent=pending.project+' · '+(pending.durationMs/60000)+' min'+(pending.goal?' · Goal: '+pending.goal:'');$('focusNoteError').textContent='';dialog.showModal();$('focusComment').focus();
 }
 function change(fn,message){
  try{const latest=readLatest();if(!latest)return false;const next=fn(latest);return next===latest?true:commit(next,typeof message==="function"?message(next,latest):message)}catch(err){$('focusError').textContent=err.message;return false}
 }
 function tick(){
  if(processing)return;
  processing=true;
  try{
   const current=getWorkspace(),active=focusOf(current).active;
   if(active&&Date.now()>=active.endAt)change(w=>advanceFocus(w),'Focus session complete');
   renderClock();openNote();
  }finally{processing=false}
 }
 function renderClock(){const w=getWorkspace(),active=focusOf(w).active;if(active)$('focusClock').textContent=display(remainingFocus(w));else if(pendingFocus(w))$('focusClock').textContent='00:00'}
 form.addEventListener('submit',e=>{e.preventDefault();$('focusError').textContent='';const project=form.elements.project.value,minutes=Number(form.elements.minutes.value),goal=form.elements.goal.value;if(change(w=>startFocus(w,project,minutes,Date.now(),undefined,goal),'Focus timer started')){asked=null;render();tick()}});
 $('focusCancel').addEventListener('click',()=>ask('Cancel this focus session?','The running timer stops without recording a completed session.',()=>{change(w=>cancelFocus(w),next=>pendingFocus(next)?'Focus session complete':'Focus timer canceled');render();tick()}));
 $('focusResumeNote').addEventListener('click',()=>openNote(true));
 $('focusLater').addEventListener('click',()=>dialog.close());
 function finish(note){$('focusNoteError').textContent='';const id=$('focusNoteId').value;if(change(w=>noteFocus(w,id,note),'Progress saved')){dialog.close();render()}else $('focusNoteError').textContent='Progress not saved. Your draft remains here.'}
 noteForm.addEventListener('submit',e=>{e.preventDefault();const note=$('focusComment').value.trim();if(!note){$('focusNoteError').textContent='Write a comment, or choose Skip comment.';return}finish(note)});
 $('focusSkip').addEventListener('click',()=>finish(''));
 dialog.addEventListener('close',()=>{if(lastFocus?.isConnected)lastFocus.focus();else $('focusResumeNote').focus()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});window.addEventListener('focus',tick);
 setInterval(tick,1000);
 return {render,tick};
}
