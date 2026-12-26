'use client';

import PortfolioLink from './PortfolioLink';
import {useId,useState} from 'react';
import {ArrowUpRight,Plus,Minus} from 'lucide-react';
import {defaultFAQs} from './FAQAccordion';
import styles from './LandingFAQ.module.css';

export default function LandingFAQ(){
 const [open,setOpen]=useState<number|null>(0);
 const id=useId();
 return <div className={styles.layout}>
   <div className={styles.intro}>
     <h2 className={styles.title}>Common <span>questions</span></h2>
     <p>Clear answers before we start.</p>
     <PortfolioLink className={styles.contact} href="/contact">Talk to us <ArrowUpRight size={19} aria-hidden="true"/></PortfolioLink>
   </div>
   <div className={styles.list} aria-label="Frequently asked questions">
    {defaultFAQs.map((item,index)=>{
      const isOpen=open===index;
      const trigger=`${id}-trigger-${index}`,panel=`${id}-panel-${index}`;
      return <div className={styles.row} data-open={isOpen} key={item.question}>
       <h3 className={styles.heading}>
        <button type="button" id={trigger} aria-expanded={isOpen} aria-controls={panel} onClick={()=>setOpen(isOpen?null:index)} className={styles.trigger}>
         <span>{item.question}</span><span className={styles.icon} aria-hidden="true">{isOpen?<Minus size={20}/>:<Plus size={20}/>}</span>
        </button>
       </h3>
       <div className={styles.panel} id={panel} role="region" aria-labelledby={trigger} aria-hidden={!isOpen}>
        <div className={styles.panelInner}><p>{item.answer}</p></div>
       </div>
      </div>;
    })}
   </div>
 </div>;
}
