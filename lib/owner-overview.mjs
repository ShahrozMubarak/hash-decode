/** @typedef {Record<string, unknown>} Row */
/** @param {unknown} value @returns {number|null} */
export function count(value){return typeof value==='number'&&Number.isSafeInteger(value)&&value>=0?value:null}
/** @param {unknown} value @returns {Row[]} */
const list=value=>Array.isArray(value)?value.filter(v=>v&&typeof v==='object'&&!Array.isArray(v)).slice(0,10):[];
/** @param {unknown} value */
function dayKey(value){if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T/.test(value))return null;const ms=Date.parse(value);return Number.isFinite(ms)?new Date(ms).toISOString().slice(0,10):null}
/** @param {Row} data */
export function overviewMetrics(data){
 const raw=data.counts&&typeof data.counts==='object'?/** @type {Row} */(data.counts):{};
 const keys=['Inquiries in 30 days','Portfolio projects','Published posts','Draft posts','Emails needing attention','Subscribers','Team profiles'];
 const counts=Object.fromEntries(keys.map(k=>[k,count(raw[k])]));
 const published=counts['Published posts'],drafts=counts['Draft posts'];
 const publication=published===null||drafts===null?null:{published,drafts,total:published+drafts,percent:published+drafts?Math.round(published/(published+drafts)*100):null};
 const inventory=[{label:'Portfolio projects',value:counts['Portfolio projects']},{label:'Published articles',value:published},{label:'Draft articles',value:drafts},{label:'Team profiles',value:counts['Team profiles']},{label:'Active subscribers',value:counts['Subscribers']}];
 const attention=list(data.attention),statusLabels=['Failed','Pending','Skipped','Sent','Other'],attentionMix=statusLabels.map(label=>({label,value:attention.filter(row=>{const s=typeof row.emailStatus==='string'?row.emailStatus.toLowerCase():'';return label==='Other'?!['failed','pending','skipped','sent'].includes(s):s===label.toLowerCase()}).length}));
 const audit=list(data.activity),grouped=new Map();for(const row of audit){const day=dayKey(row.createdAt);if(day)grouped.set(day,(grouped.get(day)||0)+1)}
 const activity=[...grouped].sort(([a],[b])=>a.localeCompare(b)).map(([day,value])=>({day,value}));
 return {counts,publication,inventory,attentionMix,attentionCount:Array.isArray(data.attention)?attention.length:null,activity,auditCount:Array.isArray(data.activity)?audit.length:null,undatedCount:audit.length-activity.reduce((n,r)=>n+r.value,0)};
}
