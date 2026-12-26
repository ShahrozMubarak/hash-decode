'use client';
import {useLayoutEffect} from 'react';
import {readPerformanceTier,watchPerformanceTier} from '@/lib/performance-tier';
/** A single ephemeral root attribute coordinates optional landing decoration. */
export default function AdaptivePerformance(){
 useLayoutEffect(()=>{
  const root=document.documentElement;
  const update=()=>{const tier=readPerformanceTier();if(root.dataset.hdPerformance!==tier){root.dataset.hdPerformance=tier;window.dispatchEvent(new Event('hd:performance-change'));}};
  update();
  const stop=watchPerformanceTier(update);
  return()=>{stop();delete root.dataset.hdPerformance;};
 },[]);
 return null;
}
