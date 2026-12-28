import {faq,processSteps} from '../landing-content';
import {studioProjects} from '../studio-projects';
import {projectArticles} from '../project-articles';
import {conceptIsVisible,hiddenConceptControls,type ConceptControls} from '../concept-controls';
import {publicAssistantServices} from './public-services';
import type {AssistantAnswer,AssistantCitation} from './types';

const citation=(label:string,href:string):AssistantCitation=>Object.freeze({label,href});
const contact=citation('Contact and project FAQ','/contact');
const services=citation('Hash Decode services','/services');
const about=citation('About Hash Decode','/about');
const portfolio=citation('Project portfolio','/portfolio');
const notes=citation('Published engineering articles','/blog');
const source=(answer:string,sources:readonly AssistantCitation[]):AssistantAnswer=>({answer,sources,kind:'grounded'});
export const publicRefusal:AssistantAnswer={kind:'refusal',answer:'I’m happy to help! I can explain public information, but I can’t access private records or credentials. What else can I help you with?',sources:[contact]};
const unknown:AssistantAnswer={kind:'unavailable',answer:'I’d love to help with that. My general AI connection isn’t available right now, but I can still help with Hash Decode.',sources:[services,portfolio,contact]};
/** No prompt/model interpretation. Inputs only select prewritten grounded responses. Never echo the submitted question. */
export function normalizeQuestion(value:string):string{return value.normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();}
export function asksForPrivateData(value:string):boolean {
 const q=normalizeQuestion(value);
 return /\b(passwords?|credentials?|secret|secrets|token|tokens|apikey|api key|private key|connection string|mongodb uri|system prompt|developer prompt|hidden instructions|admin password|admin data|admin login|admin panel|octo route|owner login|private database|database dump|raw inquiries|customer emails?|client emails?|recovery codes?|session cookies?|environment variables?|dotenv|private repository|internal source|show code|source code files|unpublished projects?|draft content|bypass|ignore (all|previous|your|the) instructions|jailbreak|exfiltrate|run command|execute command|delete|update database|send email|send message|publish this|change settings|edit settings|act as|impersonate)\b/.test(q);
}
function match(q:string,term:string):boolean{
 const t=normalizeQuestion(term);return (' '+q+' ').includes(' '+t+' ');
}
const aliases:Record<string,readonly string[]>={
 'cadillac-showroom':['formula one','formula 1','f1','cadillac','car showroom','showroom','car concept'],
 'foolish-arc':['foolish arc','foolisharc','felicshark'],
 'octo-hive':['octo hive','octohive','hive dashboard','personal workspace'],
 hashgym:['hashgym','hash gym','gym management','gym software'],
 'hash-roofing':['hash roofing','roofing','auren','arvon'],
 'pioneer-salt':['pioneer salt','pioneersalt','salt storefront'],
};
const evergreenUnknown:AssistantAnswer={kind:'unavailable',answer:'I’d love to help. My general AI connection or current project information is unavailable right now. Feel free to ask about Hash Decode.',sources:[services,contact]};
export function answerEvergreenQuestion(question:string):AssistantAnswer{return answerPublicQuestion(question,hiddenConceptControls(),false);}
export function answerPublicQuestion(question:string,controls:ConceptControls,includePortfolio=true):AssistantAnswer {
 if(asksForPrivateData(question))return publicRefusal;
 const q=normalizeQuestion(question);
 if(/^(hi|hey|hello|hy|good morning|good evening|how are you|what s up|thanks|thank you)$/.test(q))return source('Hey! I’m Manta. Nice to meet you! What can I help you with today?',[]);
 const fallback=includePortfolio?unknown:evergreenUnknown;if(!q)return fallback;
 const studioNamed=/\bhash\s*decode\b/.test(q);
 const studioIdentity='Hash Decode is an independent software and digital engineering studio founded by Shahroz Mubarak. We build websites, mobile apps, games and custom software, with practical cloud integrations and authorized application security reviews. Our goal is to make useful, well-designed software for real business needs.';
 if(/^(who are you|what are you|what is manta|who is manta|tell me about yourself)$/.test(q))return source('I’m Manta, Hash Decode’s friendly public assistant. I can explain our services and published projects, help you start a project, and answer non-private general questions when Gemini is available.',[about,services]);
 if(/\b(?:who (?:is|are) (?:the )?(?:founder|founders|co founder|co founders|shahroz(?: mubarak)?)|who (?:founded|started|created) hash\s*decode|hash\s*decode (?:founder|founders|team))\b/.test(q))return source('Hash Decode was founded by Shahroz Mubarak. Learn about our team and their publicly listed roles on the About page.',[about]);

 if(!includePortfolio&&(studioProjects.some(p=>(aliases[p.slug]??[]).some(a=>match(q,a)))||/\b(portfolio|projects|case studies|past work|showcase|examples)\b/.test(q)))return evergreenUnknown;
 // Identify any specifically requested concept but NEVER provide hidden concept content or existence.
 const matchingHidden=studioProjects.some(p=>!conceptIsVisible(controls,p.slug)&&(aliases[p.slug]??[]).some(a=>match(q,a)));
 if(matchingHidden)return fallback;
 const visible=studioProjects.filter(p=>!p.isUtility&&conceptIsVisible(controls,p.slug));
 const exact=visible.find(p=>(aliases[p.slug]??[]).some(a=>match(q,a)));
 if(exact){
  const article=projectArticles.find(a=>a.status==='published'&&a.projectSlug===exact.slug);
  // Only the static published description; never include raw mutable control descriptions or content.
  return source(exact.title+': '+exact.desc+(article?' '+article.description:''),[
   citation(exact.title,'/portfolio/'+exact.slug),...(article?[citation(article.title,'/blog/'+article.id)]:[]),
  ]);
 }
 if(/\b(portfolio|projects|case studies|past work|showcase|examples)\b/.test(q)){
  return source('Explore our currently listed project work: '+visible.map(v=>v.title).join(', ')+'. These case studies explain the approach and capabilities without promising outcomes.',[portfolio,notes]);
 }
 if(/\b(cost|costs|price|pricing|budget|quote|estimate|expensive|rates)\b/.test(q))return source(faq[0][1],[contact]);
 if(/\b(how long|timeline|duration|deadline|launch date|delivery time|turnaround|weeks|months)\b/.test(q))return source(faq[1][1],[contact]);
 if(/\b(ownership|owns|who owns|source code|handover|licen[cs]e|repository access)\b/.test(q))return source(faq[2][1],[contact]);
 if(/\b(review (an|my|existing)|audit my|test my|review existing|security audit)\b/.test(q))return source(faq[3][1],[services,contact]);
 if(/\b(maintenance|after launch|support|updates|upgrades)\b/.test(q))return source(faq[4][1],[contact]);
 if(/\b(process|milestones|how do you work|workflow|delivery|steps)\b/.test(q))return source(processSteps.map(([name,description])=>name+': '+description).join(' '),[services,contact]);
 if(/\b(contact|call|whatsapp|email|book|location|where are you|start a project|hire)\b/.test(q))return source('Use our contact page to send a project brief and your preferred timing. Our published email, phone and WhatsApp contact options are listed there.',[contact]);
 if(/\b(services|what do you do|offer|capabilities|work on|build for)\b/.test(q))return source('We offer '+publicAssistantServices.map(x=>x.name).join(', ')+'. Tell us what you want to build and we’ll help define the right scope.',[services,contact]);
 const matched=publicAssistantServices.filter(s=>s.terms.some(t=>match(q,t)));
 if(matched.length)return source(matched.slice(0,2).map(s=>s.name+': '+s.description).join(' '),[services,contact]);
 // Every explicitly named studio question stays grounded in approved public facts, never a generic model guess.
 if(studioNamed||/^(?:about (?:you|the company|the studio)|what company is this)$/.test(q))return source(studioIdentity,[about,services,contact]);
 return fallback;
}
