'use client';
import {overviewMetrics} from '@/lib/owner-overview.mjs';
type Row=Record<string,unknown>;
type DashboardView='overview'|'inquiries'|'projects'|'concepts'|'posts'|'founders'|'subscribers'|'settings'|'security';
type Item={label:string;value:number|null};
const fmt=(value:number|null)=>value===null?'—':value.toLocaleString();
const dayLabel=(day:string)=>new Intl.DateTimeFormat('en-GB',{month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(day+'T00:00:00Z'));
function Bars({items}:{items:Item[]}){
 const max=Math.max(1,...items.map(item=>item.value??0));
 return <ul className="oa-bars">{items.map(item=><li key={item.label}><div><span>{item.label}</span><strong>{fmt(item.value)}</strong></div><span aria-hidden="true" className="oa-bar-track"><span style={{width:(item.value===null?0:item.value/max*100)+'%'}}/></span></li>)}</ul>;
}
function Empty({children}:{children:string}){return <p className="oa-empty">{children}</p>}
export default function OwnerOverview({data,navigate}:{data:Row;navigate:(view:DashboardView)=>void}){
 const metrics=overviewMetrics(data),{counts,publication,inventory,attentionMix,attentionCount,activity,auditCount,undatedCount}=metrics;
 const kpis:[string,string,string,DashboardView][]=[['Inquiries in 30 days','Inquiries','Last 30 days','inquiries'],['Portfolio projects','Portfolio','Current project records','projects'],['Published posts','Published','Live articles','posts'],['Subscribers','Subscribers','Active subscriptions','subscribers']];
 return <section className="oa-dashboard" aria-label="Studio overview">
  <div className="oa-kpis">{kpis.map(([key,title,context,view],index)=><article className={'oa-kpi '+(index===0?'oa-kpi-primary':'')} key={key}><div className="oa-kpi-top"><span>{title}</span><span className="oa-kpi-index" aria-hidden="true">0{index+1}</span></div><strong>{fmt(counts[key])}</strong><div className="oa-kpi-bottom"><span>{context}</span><button aria-label={'Open '+title} onClick={()=>navigate(view)}>↗</button></div></article>)}</div>
  <div className="oa-section-line"><div><p>STUDIO INTELLIGENCE</p><h2>Operations analytics</h2></div><span>Current records · no traffic tracking</span></div>
  <div className="oa-grid">
   <article className="oa-panel oa-inventory"><div className="oa-panel-head"><div><p>01 / INVENTORY</p><h3>Studio records</h3></div><button className="oa-link" onClick={()=>navigate('projects')}>Portfolio ↗</button></div><p className="oa-description">Counts by record type, not a shared total.</p><Bars items={inventory}/></article>
   <article className="oa-panel"><div className="oa-panel-head"><div><p>02 / PUBLISHING</p><h3>Article state</h3></div><button className="oa-link" onClick={()=>navigate('posts')}>Blog ↗</button></div><p className="oa-description">Live published and draft articles only; scheduled posts excluded.</p>
     {publication&&publication.total>0?<div className="oa-publication"><div className="oa-ring-wrap"><svg viewBox="0 0 128 128" aria-hidden="true"><circle cx="64" cy="64" r="52" fill="none" stroke="#e8edf1" strokeWidth="13"/><circle cx="64" cy="64" r="52" fill="none" stroke="#28577e" strokeWidth="13" pathLength="100" strokeDasharray={(publication.published/publication.total*100)+' 100'} transform="rotate(-90 64 64)"/></svg><div className="oa-ring-number"><strong>{publication.percent}%</strong><span>Published</span></div></div><ul className="oa-ring-key"><li><i className="oa-dot blue"/><span>Published</span><strong>{fmt(publication.published)}</strong></li><li><i className="oa-dot grey"/><span>Drafts</span><strong>{fmt(publication.drafts)}</strong></li></ul></div>:<Empty>{publication?'No published or draft articles yet.':'Publication counts unavailable.'}</Empty>}
   </article>
   <article className="oa-panel oa-activity"><div className="oa-panel-head"><div><p>03 / AUDIT</p><h3>Recent workspace activity</h3></div><button className="oa-link" onClick={()=>navigate('security')}>Security ↗</button></div><p className="oa-description">Events by day (UTC) in the latest ten records only. Not a full history or traffic chart.</p>
    {activity.length?<><div className="oa-activity-chart" aria-hidden="true">{activity.map(item=><div key={item.day}><span className="oa-event-count">{item.value}</span><div className="oa-event-area"><span style={{height:(item.value/Math.max(1,...activity.map(x=>x.value))*100)+'%'}}/></div><span>{dayLabel(item.day)}</span></div>)}</div><details className="oa-data"><summary>View event counts by date</summary><table><caption className="oa-sr">Counts by UTC date (latest 10 audit records)</caption><thead><tr><th>Date (UTC)</th><th>Events</th></tr></thead><tbody>{activity.map(item=><tr key={item.day}><td>{item.day}</td><td>{item.value}</td></tr>)}</tbody></table></details>{undatedCount>0&&<p className="oa-description">{undatedCount} record(s) have no valid date.</p>}</>:<Empty>{auditCount===null?'Audit data unavailable.':'No dated audit events to chart yet.'}</Empty>}
   </article>
   <article className="oa-panel oa-attention"><div className="oa-panel-head"><div><p>04 / INBOX</p><h3>Attention queue</h3></div><button className="oa-link" onClick={()=>navigate('inquiries')}>Inbox ↗</button></div><div className="oa-attention-total"><strong>{fmt(counts['Emails needing attention'])}</strong><span>Emails needing attention<br/>across current inquiry records</span></div><p className="oa-description">Email states in the latest {attentionCount===null?'unavailable':attentionCount} attention records (maximum 10).</p>{attentionCount!==null&&attentionCount>0?<Bars items={attentionMix}/>:<Empty>{attentionCount===null?'Queue records unavailable.':'No records in the attention queue.'}</Empty>}</article>
  </div>
  <div className="oa-section-line"><div><p>STUDIO CONTROL</p><h2>Quick access</h2></div><span>Open an existing management view</span></div>
  <div className="oa-shortcuts">{([['Portfolio','projects'],['Studio concepts','concepts'],['Articles','posts'],['Team','founders'],['Site settings','settings'],['Security','security']] as [string,DashboardView][]).map(([label,view])=><button key={view} onClick={()=>navigate(view)}><span>{label}</span><span aria-hidden="true">↗</span></button>)}</div>
 </section>
}
