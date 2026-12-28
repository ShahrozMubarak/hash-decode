'use client';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {createPortal} from 'react-dom';
import {ASSISTANT_QUESTION_LIMIT,PUBLIC_GUIDE_QUESTIONS,OWNER_GUIDE_QUESTIONS,type AssistantAnswer,type AssistantCitation} from '@/lib/assistant/types';
import styles from './StudioAssistant.module.css';

type Props={mode:'visitor'}|{mode:'owner';csrf:string};
const permittedHref=(href:string,owner:boolean)=>owner?href==='/octo':/^\/(?:services|contact|portfolio(?:\/[a-z0-9-]+)?|blog(?:\/[a-z0-9-]+)?)$/.test(href);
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
 const [mounted,setMounted]=useState(false),[open,setOpen]=useState(owner),[question,setQuestion]=useState(''),[busy,setBusy]=useState(false),[result,setResult]=useState<AssistantAnswer|null>(null),[error,setError]=useState('');
 const trigger=useRef<HTMLButtonElement>(null),input=useRef<HTMLInputElement>(null),controller=useRef<AbortController|null>(null),lock=useRef(false);
 useEffect(()=>{queueMicrotask(()=>setMounted(true));return()=>controller.current?.abort();},[]);
 useEffect(()=>{
  if(!open||owner)return;
  function escape(e:KeyboardEvent){if(e.key==='Escape'){setOpen(false);trigger.current?.focus();}}
  document.addEventListener('keydown',escape);return()=>document.removeEventListener('keydown',escape);
 },[open,owner]);
 async function ask(value:string){
  const text=value.trim();if(!text||text.length>ASSISTANT_QUESTION_LIMIT||lock.current)return;
  lock.current=true;setBusy(true);setError('');setResult(null);setQuestion('');
  const abort=new AbortController();controller.current=abort;
  const timer=setTimeout(()=>abort.abort(),10000);
  try{
   const endpoint=owner?'/api/assistant/owner':'/api/assistant/public';
   const response=await fetch(endpoint,{method:'POST',credentials:owner?'same-origin':'omit',cache:'no-store',redirect:'error',signal:abort.signal,
    headers:{'Content-Type':'application/json',...(props.mode==='owner'?{'x-csrf-token':props.csrf}:{})},
    body:JSON.stringify({question:text})});
   const decoded=decodeAnswer(await response.json(),owner);
   if(!response.ok||!decoded)throw Error('Guide unavailable');
   setResult(decoded);
  }catch{setError(owner?'Owner guide unavailable. Check your owner session and try again.':'The guide is temporarily unavailable. Use our services or contact page.');}
  finally{clearTimeout(timer);controller.current=null;lock.current=false;setBusy(false);}
 }
 function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();void ask(question);}
 const suggestions=owner?OWNER_GUIDE_QUESTIONS:PUBLIC_GUIDE_QUESTIONS;
 const panel=<section className={owner?styles.ownerPanel:styles.panel} aria-label={owner?'Private Manta owner guide':'Manta Hash Decode guide'} id={owner?'manta-owner-guide':'manta-visitor-guide'}>
   <header className={styles.header}><Icon/><div><strong>Manta</strong><span>{owner?'Private owner guide · local only':'Hash Decode public guide'}</span></div>{!owner&&<button type="button" className={styles.close} aria-label="Close Manta guide" onClick={()=>{setOpen(false);trigger.current?.focus();}}>×</button>}</header>
   <div className={styles.body}>
    <p className={styles.intro}>{owner?'Read-only site management guidance and authorized aggregate counts. No visitor records, credentials or actions.':'Ask about Hash Decode’s services, projects and process. Answers use approved public information.'}</p>
    <div className={styles.suggestions}>{suggestions.map(text=><button type="button" key={text} disabled={busy} onClick={()=>void ask(text)}>{text}</button>)}</div>

    <form onSubmit={submit} className={styles.form}>
     <label htmlFor={owner?'manta-owner-question':'manta-public-question'}>Ask a short question</label>
     <div className={styles.inputRow}><input ref={input} id={owner?'manta-owner-question':'manta-public-question'} value={question} onChange={e=>setQuestion(e.target.value)} maxLength={ASSISTANT_QUESTION_LIMIT} placeholder={owner?'e.g. Which posts need attention?':'e.g. Can you build an app?'} autoComplete="off" required disabled={busy}/><button disabled={busy||!question.trim()} type="submit">Ask</button></div>
     <p className={styles.notice}>Never enter passwords, codes or personal data. No conversation history is saved.</p>
    </form>
    <div className={styles.response} aria-live="polite" aria-atomic="true">
     {busy&&<p role="status">Checking approved information…</p>}
     {error&&<p role="alert">{error} {!owner&&<a href="/contact">Contact us</a>}</p>}
     {result&&<><p className={styles.mode}>{result.mode==='gemini'?'Gemini-assisted public guidance':'Local knowledge guide'}</p><p className={styles.answer}>{result.answer}</p>{!!result.sources.length&&<ul className={styles.sources}>{result.sources.map(s=><li key={s.href}><a href={s.href}>{s.label}</a></li>)}</ul>}</>}
    </div>
   </div>
 </section>;
 if(owner)return panel;
 if(!mounted)return null;
 return createPortal(<div className={styles.wrap}>{open&&panel}<button type="button" className={styles.trigger} ref={trigger} aria-label={open?'Close Manta guide':'Open Manta guide'} aria-expanded={open} aria-controls={open?'manta-visitor-guide':undefined} onClick={()=>{setOpen(!open);if(!open)queueMicrotask(()=>input.current?.focus());}}><Icon/><span>Manta</span></button></div>,document.body);
}
