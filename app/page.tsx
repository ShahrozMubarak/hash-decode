import MotionLanding from '@/components/studio/MotionLanding';
import {listProjects,listFounders,studioCopy} from '@/lib/studio-data';
import {studioSchema,safeJson} from '@/lib/structured';
import {runtime} from '@/lib/abuse';
import {meta,origin} from '@/lib/meta';
import {description} from '@/lib/offering';

export const revalidate=300;
export const metadata=meta('Hash Decode | Web, App & Software Development',description,'/');
export default async function Home(){
  const [projects,founders,copy]=await Promise.all([listProjects(),listFounders(),studioCopy()]);
  const intro = copy.intro === 'Custom software, web platforms and security reviews for teams building their next release.' ? '' : copy.intro;
  return <>
    {origin && <script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJson(studioSchema(origin,runtime('SERVICE_AREA')))}}/>}
    <MotionLanding projects={projects} founders={founders} intro={intro}/>
  </>;
}
