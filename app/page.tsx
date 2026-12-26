import MotionLanding from '@/components/studio/MotionLanding';
import {getLinks} from '@/lib/cms';
import {listProjects,listFounders,studioCopy} from '@/lib/studio-data';
import {studioSchema,safeJson} from '@/lib/structured';
import {runtime} from '@/lib/abuse';
import {meta,origin} from '@/lib/meta';
import {getPublicConceptControls} from '@/lib/concept-controls-data';
import {controlledStudioProjects} from '@/lib/concept-controls';
export const revalidate=300;
export const metadata=meta('Software Design & Engineering Studio','Hash Decode is an independent software studio founded by Shahroz Mubarak, building websites, apps, games and custom software with authorized security reviews.','/');
export default async function Home(){
 const [projects,founders,links,copy,controls]=await Promise.all([listProjects(),listFounders(),getLinks(),studioCopy(),getPublicConceptControls()]);
 return <>{origin&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJson(studioSchema(origin,runtime('SERVICE_AREA')))}}/>}<MotionLanding galleryProjects={controlledStudioProjects(controls)} projects={projects} founders={founders} links={links} intro={copy.intro} availability={copy.availability}/></>;
}
