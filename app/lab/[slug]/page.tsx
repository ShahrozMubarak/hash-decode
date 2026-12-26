import {meta} from '@/lib/meta';
import Link from 'next/link';
import {ArrowLeft} from 'lucide-react';
import editorial from '@/components/studio/EditorialInterior.module.css';
import styles from './LabPage.module.css';
import {notFound} from 'next/navigation';import {OrbitLab,RelayLab} from '@/components/studio/Lab';import {listProjects} from '@/lib/studio-data';
export const revalidate = 300;export async function generateMetadata({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;const item=(await listProjects()).find(p=>p.slug===slug);
 return item?{...meta(item.title+' Interactive Study',item.summary,'/lab/'+slug),robots:{index:false,follow:true}}:{title:'Study unavailable',robots:{index:false}};
}
export default async function Lab({params}:{params:Promise<{slug:string}>}) {
 const {slug}=await params;
 if(!['orbit-console','relay-board'].includes(slug)) notFound();
 const p=(await listProjects()).find(x=>x.slug===slug);
 if(!p) notFound();
 return (
  <div className={editorial.page}>
   <Link href={'/portfolio/'+slug} className={styles.back}><ArrowLeft size={18} aria-hidden="true" /> Case study</Link>
   <header className={`${editorial.intro} ${styles.intro}`}>
    <div><span className={styles.label}>Interactive studio concept</span><h1>{p.title}.</h1></div>
    <p>{slug==='orbit-console'?'Adjust the controls to shape the signal.':'Add a task and move it through the delivery stages. Changes stay in this session.'}</p>
   </header>
   <section className={styles.labPanel} aria-label={p.title + ' interactive study'}>
    {slug==='orbit-console'?<OrbitLab/>:<RelayLab/>}
   </section>
  </div>
 );
}
