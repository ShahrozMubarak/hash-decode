'use client';

import { usePathname } from 'next/navigation';
import PublicRouteStatus from "./PublicRouteStatus";
import MantaSilkShowcase from './MantaSilkShowcase';
import StudioAssistant from './StudioAssistant';
import { showPublicCompanion } from '@/lib/public-companion';

/** The shared companion stays mounted across public-to-public route changes. */
export default function PageExperience() {
  const path = usePathname();
  return <><PublicRouteStatus path={path}/>{showPublicCompanion(path) ? <MantaSilkShowcase /> : null}{path==='/'?<StudioAssistant mode="visitor"/>:null}</>;
}
