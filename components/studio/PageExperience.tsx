'use client';

import { usePathname } from 'next/navigation';
import {useEffect,useState} from 'react';
import PublicRouteStatus from "./PublicRouteStatus";
import MantaSilkShowcase from './MantaSilkShowcase';
import StudioAssistant from './StudioAssistant';
import { showPublicCompanion } from '@/lib/public-companion';

/** The shared companion stays mounted across public-to-public route changes. */
export default function PageExperience() {
  const path = usePathname();
  const [mantaOpen,setMantaOpen]=useState(false);
  const home=path==='/';
  useEffect(()=>{if(!home)setMantaOpen(false);},[home]);
  return <><PublicRouteStatus path={path}/>{showPublicCompanion(path) ? <MantaSilkShowcase launcher={home?()=>setMantaOpen(v=>!v):undefined} expanded={home&&mantaOpen}/> : null}{home?<StudioAssistant mode="visitor" open={mantaOpen} onOpenChange={setMantaOpen}/>:null}</>;
}
