'use client';
import {useCallback,useEffect,useRef,useState} from "react";
import {publicRouteLabel} from "@/lib/public-route-status";
import styles from "./PublicRouteStatus.module.css";

/** A short status for real public navigation only; no percentage or loading claim. */
export default function PublicRouteStatus({path}:{path:string|null}){
 const [message,setMessage]=useState("");
 const previous=useRef(path),timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const clear=useCallback(()=>{if(timer.current)clearTimeout(timer.current);timer.current=null;setMessage("");},[]);
 const announce=useCallback((text:string)=>{if(timer.current)clearTimeout(timer.current);setMessage(text);timer.current=setTimeout(()=>{timer.current=null;setMessage("");},1800);},[]);
 useEffect(()=>{
  const label=publicRouteLabel(path);const changed=previous.current!==path;previous.current=path;
  if(!label){clear();return;}
  if(changed)announce("Opened "+label);
 },[path,announce,clear]);
 useEffect(()=>{
  if(!publicRouteLabel(path))return;
  const onStart=(event:Event)=>{
   const destination=(event as CustomEvent<{pathname?:string}>).detail?.pathname;
   const label=publicRouteLabel(destination);
   if(!label||destination===path)return;
   // Wait until the existing cancelable route-cover handler has accepted.
   queueMicrotask(()=>{if(!event.defaultPrevented)announce("Opening "+label+"…");});
  };
  window.addEventListener("hd:card-route-transition",onStart);
  return()=>window.removeEventListener("hd:card-route-transition",onStart);
 },[path,announce]);
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
 if(!publicRouteLabel(path))return null;
 return <div className={styles.host} role="status" aria-live="polite" aria-atomic="true" data-active={Boolean(message)}><span className={styles.dot} aria-hidden="true"/><span>{message}</span></div>;
}
