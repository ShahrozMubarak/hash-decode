'use client';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {createPortal} from 'react-dom';
import {ASSISTANT_QUESTION_LIMIT,OWNER_GUIDE_QUESTIONS,type AssistantAnswer,type AssistantCitation} from '@/lib/assistant/types';
import styles from './StudioAssistant.module.css';

type Props={mode:'visitor';open?:boolean;onOpenChange?:(open:boolean)=>void}|{mode:'owner';csrf:string};
const permittedHref=(href:string,owner:boolean)=>owner?href==='/octo':/^\/(?:about|services|contact|portfolio(?:\/[a-z0-9-]+)?|blog(?:\/[a-z0-9-]+)?)$/.test(href);
function decodeAnswer(raw:unknown,owner:boolean):AssistantAnswer|null{
 if(!raw||typeof raw!=='object')return null;
 const envelope=raw as {ok?:unknown;data?:unknown};
 if(envelope.ok!==true||!envelope.data||typeof envelope.data!=='object')return null;
 const result=envelope.data as AssistantAnswer;
 if(typeof result.answer!=='string'||result.answer.length>3200||!Array.isArray(result.sources)||result.sources.length>8||!['local','gemini'].includes(result.mode??'')||!['grounded','refusal','unavailable'].includes(result.kind))return null;
 if(owner&&result.mode!=='local')return null;
 const sources:AssistantCitation[]=result.sources.filter(s=>s&&typeof s.label==='string'&&s.label.length<=160&&typeof s.href==='string'&&permittedHref(s.href,owner));
 if(sources.length!==result.sources.length)return null;
 return {...result,sources};
}
function Icon(){return <span className={styles.icon} aria-hidden="true"/>;}
export default function StudioAssistant(props:Props){
 const owner=props.mode==='owner';
 const [mounted,setMounted]=useState(false),[internalOpen,setInternalOpen]=useState(owner),[question,setQuestion]=useState(''),[busy,setBusy]=useState(false),[result,setResult]=useState<AssistantAnswer|null>(null),[error,setError]=useState(''),[generalConsent,setGeneralConsent]=useState(false),[generalReady,setGeneralReady]=useState(false);
 const external=props.mode==='visitor'&&props.onOpenChange!==undefined;
 const open=props.mode==='visitor'&&props.open!==undefined?props.open:internalOpen;
 const setOpen=(next:boolean)=>{if(props.mode==='visitor'&&props.onOpenChange)props.onOpenChange(next);else setInternalOpen(next);};
 const returnFocus=()=>{if(external)document.querySelector<HTMLButtonElement>('[data-manta-launcher]')?.focus();else trigger.current?.focus();};
 const trigger=useRef<HTMLButtonElement>(null),input=useRef<HTMLInputElement>(null),controller=useRef<AbortController|null>(null),lock=useRef(false);
 useEffect(()=>{queueMicrotask(()=>setMounted(true));return()=>controller.current?.abort();},[]);
 useEffect(()=>{
  if(!open||owner)return;
  input.current?.focus();
  const capability=new AbortController();
  void fetch('/api/assistant/public',{credentials:'omit',cache:'no-store',redirect:'error',signal:capability.signal}).then(r=>r.ok?r.json():null).then(j=>{if(!capability.signal.aborted)setGeneralReady(j?.data?.generalAvailable===true);}).catch(()=>{});
  function escape(e:KeyboardEvent){if(e.key==='Escape'){setOpen(false);returnFocus();}}
  document.addEventListener('keydown',escape);return()=>{capability.abort();document.removeEventListener('keydown',escape);setGeneralConsent(false);setGeneralReady(false);};
 },[open,owner]);
 async function ask(value:string){
  const text=value.trim();if(!text||text.length>ASSISTANT_QUESTION_LIMIT||lock.current)return;
  lock.current=true;setBusy(true);setError('');setResult(null);
  const abort=new AbortController();controller.current=abort;
  const timer=setTimeout(()=>abort.abort(),10000);
  try{
   const endpoint=owner?'/api/assistant/owner':'/api/assistant/public';
   const response=await fetch(endpoint,{method:'POST',credentials:owner?'same-origin':'omit',cache:'no-store',redirect:'error',signal:abort.signal,
    headers:{'Content-Type':'application/json',...(props.mode==='owner'?{'x-csrf-token':props.csrf}:{})},
    body:JSON.stringify(!owner&&generalReady&&generalConsent?{question:text,generalConsent:true,reviewConsent:true}:{question:text})});
   if(!owner&&response.status===428){setError('Please check the 18+ consent box first for general AI questions.');return;}
   if(!owner&&response.status===429){const limit=await response.json().catch(()=>null);setError(limit?.error?.code==='DAILY_LIMIT'?'Manta has answered 100 questions today. Come back tomorrow!':'Manta is busy right now. Please try again shortly.');return;}
   if(!owner&&response.status===503){setError('Manta is taking a little break. Please try again later.');return;}
   const decoded=decodeAnswer(await response.json(),owner);
   if(!response.ok||!decoded)throw Error('Guide unavailable');
   setResult(decoded);setQuestion('');
  }catch{setError(owner?'Owner guide unavailable. Check your owner session and try again.':'The guide is temporarily unavailable. Use our services or contact page.');}
  finally{clearTimeout(timer);controller.current=null;lock.current=false;setBusy(false);}
 }
 function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();void ask(question);}
 const panel=<section className={owner?styles.ownerPanel:styles.panel} aria-label={owner?'Private Manta owner guide':'Manta Hash Decode guide'} id={owner?'manta-owner-guide':'manta-visitor-guide'}>
   <header className={styles.header}><Icon/><div><strong>Manta</strong><span>{owner?'Private owner guide · local only':'Your friendly assistant'}</span></div>{!owner&&<button type="button" className={styles.close} aria-label="Close Manta guide" onClick={()=>{setOpen(false);returnFocus();}}>×</button>}</header>
   <div className={styles.body}>
    {owner&&<><p className={styles.intro}>Read-only site management guidance and authorized aggregate counts. No visitor records, credentials or actions.</p><div className={styles.suggestions}>{OWNER_GUIDE_QUESTIONS.map(text=><button type="button" key={text} disabled={busy} onClick={()=>void ask(text)}>{text}</button>)}</div></>}

    <form onSubmit={submit} className={styles.form}>
     <label className={owner?undefined:styles.visuallyHidden} htmlFor={owner?'manta-owner-question':'manta-public-question'}>Ask a short question</label>
     <div className={styles.inputRow}><input ref={input} id={owner?'manta-owner-question':'manta-public-question'} value={question} onChange={e=>setQuestion(e.target.value)} maxLength={ASSISTANT_QUESTION_LIMIT} placeholder={owner?'e.g. Which posts need attention?':'Ask Manta…'} autoComplete="off" required disabled={busy} onPaste={e=>{if(!owner&&(e.clipboardData.files.length>0||Array.from(e.clipboardData.types).some(t=>t==='Files'||t.startsWith('image/')))){e.preventDefault();setError('Only plain-text questions are accepted.');}}} onDrop={e=>{if(!owner&&e.dataTransfer.files.length>0){e.preventDefault();setError('Files and screenshots are not accepted.');}}}/><button disabled={busy||!question.trim()} type="submit">Ask</button></div>
     {!owner&&generalReady&&(generalConsent?<button className={styles.consentStatus} type="button" onClick={()=>setGeneralConsent(false)} disabled={busy}>✓ AI consent on · Change</button>:<label className={styles.optIn}><input type="checkbox" checked={generalConsent} onChange={e=>{setGeneralConsent(e.target.checked);if(e.target.checked)setError('');}} disabled={busy}/><span>I’m 18+ and agree to send my non-private question to Google Gemini. Google may review free-tier prompts, and Hash Decode’s verified owner may review this non-private question for safety for up to 7 days.</span></label>)}
     <p className={styles.notice}>{owner?'Don’t enter private information. No chat history saved.':'100 questions shared each day. Don’t share private information.'}</p>
    </form>
    <div className={styles.response} aria-live="polite" aria-atomic="true">
     {busy&&<p role="status">Thinking…</p>}
     {error&&<p role="alert">{error} {!owner&&<a href="/contact">Contact us</a>}</p>}
     {result&&<><p className={styles.mode}>{result.mode==='gemini'?'Gemini-assisted answer':'Local knowledge guide'}</p><p className={styles.answer}>{result.answer}</p>{!!result.sources.length&&<ul className={styles.sources}>{result.sources.map(s=><li key={s.href}><a href={s.href}>{s.label}</a></li>)}</ul>}</>}
    </div>
   </div>
 </section>;
 if(owner)return panel;
 if(!mounted)return null;
 return createPortal(<div className={`${styles.wrap}${external?` ${styles.sideWrap}`:''}`}>{open&&panel}{!external&&<button type="button" className={styles.trigger} ref={trigger} aria-label={open?'Close Manta guide':'Open Manta guide'} aria-expanded={open} aria-controls={open?'manta-visitor-guide':undefined} onClick={()=>{setOpen(!open);if(!open)queueMicrotask(()=>input.current?.focus());}}><Icon/><span>Manta</span></button>}</div>,document.body);
}
