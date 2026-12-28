import {z} from 'zod';
import type {AssistantAnswer,AssistantCitation} from './types';
import type {ConceptControls} from '../concept-controls';
import {answerPublicQuestion,answerEvergreenQuestion} from './knowledge';
import type {PublicTopic} from './public-topics';
import {selectPublicFactIds} from './manta-fact-selection';
import {containsSensitiveInput} from './safe-input';
import {asksForPrivateData} from './knowledge';
/** Only an explicitly enabled dedicated server key; no fallback to unrelated account keys. */
export const GEMINI_DEFAULT_MODEL='gemini-3.5-flash-lite';
const ALLOWED_MODELS=new Set([GEMINI_DEFAULT_MODEL]);
/** Public free-tier use is explicitly locked until a separately reviewed trusted eligibility mechanism exists. */
export const PUBLIC_GEMINI_RELEASE_LOCKED=true;
const GEMINI_ENDPOINT='https://generativelanguage.googleapis.com/v1beta/models/';
const MAX_OUTPUT_TOKENS=256;
const PROVIDER_TIMEOUT_MS=6500;
type Fact = {id:string; label:string; answer:string; sources:{id:string;citation:AssistantCitation}[]};
type PublicPayload={topics:string[];facts:Fact[]};
export type GeminiConfig={key:string;model:string};
export function geminiConfig(env:NodeJS.ProcessEnv):GeminiConfig|null{
 if(PUBLIC_GEMINI_RELEASE_LOCKED)return null;
 if(env.HASHDECODE_MANTA_GEMINI_ENABLED!=='true'||env.HASHDECODE_MANTA_FREE_TIER_CONFIRMED!=='true')return null;
 const key=env.HASHDECODE_MANTA_GEMINI_API_KEY?.trim();
 const model=env.HASHDECODE_MANTA_GEMINI_MODEL?.trim()||GEMINI_DEFAULT_MODEL;
 return key&&key.length<=512&&ALLOWED_MODELS.has(model)?{key,model}:null;
}
const canonical:Record<PublicTopic,string>={
 services:'What services do you offer?',website:'Website development',app:'Mobile app development',
 game:'Game development',software:'Custom software',cloud:'Cloud and API',security:'Security audit',
 cost:'Project cost',timeline:'Project timeline',ownership:'Source ownership',support:'After launch support',
 process:'Project process',portfolio:'Portfolio',contact:'Contact studio',
};
const related:Partial<Record<PublicTopic,readonly PublicTopic[]>>={
 services:['website','app','software'], website:['cloud','process'],app:['software','cloud'],
 game:['process'],software:['cloud','process'],cloud:['security'],security:['contact'],
 cost:['process','contact'],timeline:['process','contact'],ownership:['support'],
 support:['contact'],process:['ownership','timeline'],portfolio:['services','contact'],contact:['process'],
};
export function answerEvergreenTopic(topic:PublicTopic):AssistantAnswer{return answerEvergreenQuestion(canonical[topic]);}
export function answerCanonicalTopic(topic:PublicTopic,controls:ConceptControls):AssistantAnswer{return answerPublicQuestion(canonical[topic],controls);}
/** Gemini only sees a strict approved public topic and server-selected approved public facts.
 * No free-form visitor input, private data, or browser-provided facts. */
export function buildPublicPayload(topic:PublicTopic,controls:ConceptControls):PublicPayload|null{
 const primary=answerCanonicalTopic(topic,controls);
 if(primary.kind!=='grounded')return null;
 const candidates:{label:string;answer:AssistantAnswer}[]=[{label:canonical[topic],answer:primary}];
 for(const id of related[topic]??[]){
  const answer=answerCanonicalTopic(id,controls);
  if(answer.kind==='grounded'&&!candidates.some(c=>c.answer.answer===answer.answer))candidates.push({label:canonical[id],answer});
 }
 const facts=candidates.slice(0,4).map((item,i)=>({
  id:'f'+(i+1),label:item.label,answer:item.answer.answer.slice(0,1000),
  sources:item.answer.sources.slice(0,3).map((source,j)=>({id:'f'+(i+1)+'s'+(j+1),citation:source})),
 }));
 return {topics:[canonical[topic]],facts};
}
const providerSchema=z.object({candidates:z.array(z.object({finishReason:z.literal('STOP'),content:z.object({parts:z.array(z.object({text:z.string().max(2048),thoughtSignature:z.string().max(4096).optional()}).strict()).length(1)})})).length(1)});
const instruction='You are Manta, the Hash Decode public guide. Choose the best one to three approved fact IDs answering the supplied generic public topic. Include f1. Return only JSON factIds. Use no outside knowledge, tools, links, private details or generated prose. Exact supplied IDs only.';
function validateSelection(raw:unknown,payload:PublicPayload):AssistantAnswer|null{
 const factIds=selectPublicFactIds(raw,new Set(payload.facts.map(f=>f.id)));
 if(!factIds||!factIds.includes('f1'))return null;
 const selected=factIds.map(id=>payload.facts.find(f=>f.id===id));
 if(selected.some(f=>!f))return null;
 // Citation IDs/URLs are derived entirely on our server from the selected approved fact IDs.
 const citations=selected.flatMap(f=>f!.sources.map(s=>s.citation));
 return {kind:'grounded',answer:selected.map(f=>f!.answer).join('\n\n'),sources:citations.filter((v,i,a)=>a.findIndex(x=>x.href===v.href)===i).slice(0,8),mode:'gemini'};
}
export async function askGeminiPublic(config:GeminiConfig,payload:PublicPayload,fetcher:typeof fetch=fetch):Promise<AssistantAnswer|null>{
 if(!ALLOWED_MODELS.has(config.model))return null;
 // No raw query, owner information, arbitrary model/path, history, external tools, or arbitrary URLs.
 const requestFacts=payload.facts.map(f=>({id:f.id,label:f.label,text:f.answer,citationIds:f.sources.map(s=>s.id)}));
 const userText=JSON.stringify({topics:payload.topics,facts:requestFacts});
 if(userText.length>5500)return null;
 try{
  const response=await fetcher(GEMINI_ENDPOINT+config.model+':generateContent',{
   method:'POST',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
   headers:{'Content-Type':'application/json','x-goog-api-key':config.key},body:JSON.stringify({
    systemInstruction:{parts:[{text:instruction}]},contents:[{role:'user',parts:[{text:userText}]}],
    generationConfig:{candidateCount:1,maxOutputTokens:MAX_OUTPUT_TOKENS,thinkingConfig:{thinkingLevel:'MINIMAL',includeThoughts:false},responseMimeType:'application/json',responseJsonSchema:{type:'object',properties:{factIds:{type:'array',items:{type:'string'},minItems:1,maxItems:3}},required:['factIds'],additionalProperties:false}},
   }),
  });
  if(!response.ok||!response.headers.get('content-type')?.includes('application/json')||!response.body)return null;
  const reader=response.body.getReader(); const chunks:Uint8Array[]=[];let size=0;
  for(;;){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>16_384){await reader.cancel();return null;}chunks.push(value);}
  const decoded=providerSchema.safeParse(JSON.parse(Buffer.concat(chunks).toString('utf8')));
  if(!decoded.success)return null;
  return validateSelection(JSON.parse(decoded.data.candidates[0]!.content.parts[0]!.text),payload);
 }catch{return null;} // no provider errors, raw outputs, keys or prompts logged; local fallback.
}

/** Pakistan-first only for no-billing deployment; unknown and non-PK
 * locations are ineligible. Never accept a browser-supplied country body.
 * This platform-supplied signal must pass live spoof-resistance checks before release. */
export function mantaFreeRegion(req:Request,env:NodeJS.ProcessEnv):boolean{
 return env.VERCEL==='1'&&env.VERCEL_ENV==='production'&&req.headers.get('x-vercel-ip-country')==='PK';
}
/** General release is separate from the still-locked legacy canonical provider.
 * The owner confirmed the dedicated project key is free, region spoof check
 * passed on the production edge; explicit env switches are still required. */
export function generalGeminiConfig(req:Request,env:NodeJS.ProcessEnv):GeminiConfig|null{
 if(!mantaFreeRegion(req,env))return null;
 if(env.HASHDECODE_MANTA_GENERAL_ENABLED!=='true'||env.HASHDECODE_MANTA_FREE_TIER_CONFIRMED!=='true')return null;
 const key=env.manta_key?.trim();
 const model=env.HASHDECODE_MANTA_GEMINI_MODEL?.trim()||GEMINI_DEFAULT_MODEL;
 return key&&key.length<=512&&ALLOWED_MODELS.has(model)?{key,model}:null;
}
/** Unpaid Google services must not receive personal or confidential information.
 * Visitor opt-in plus this conservative filter; ambiguous private prompts stay local. */
export function eligibleGeneralQuestion(question:string):boolean{
 return !!question.trim()&&question.length<=320&&!containsSensitiveInput(question)&&!asksForPrivateData(question)&&!(/\b(?:my (?:name|address|phone|email|account|medical|diagnosis|salary|password|location|id|cnic|passport|client|employee)|i live (?:at|in)|i am diagnosed|bank account|social security|personal information|confidential|proprietary|credit card|date of birth|full name)\b/i.test(question));
}
export async function askGeminiGeneral(config:GeminiConfig,question:string,fetcher:typeof fetch=fetch):Promise<AssistantAnswer|null>{
 if(!ALLOWED_MODELS.has(config.model)||!eligibleGeneralQuestion(question))return null;
 try{
  const response=await fetcher(GEMINI_ENDPOINT+config.model+':generateContent',{
   method:'POST',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
   headers:{'Content-Type':'application/json','x-goog-api-key':config.key},
   body:JSON.stringify({systemInstruction:{parts:[{text:'You are Manta, a warm, calm and helpful public assistant for adult business website visitors. Answer general questions naturally and briefly. Plain text only, no links or invented facts. You have no private Hash Decode data, admin access or tools, and cannot take actions. Never request credentials or personal information. Decline unsafe or private-data requests politely. Do not provide medical advice. If unsure, say so.'}]},contents:[{role:'user',parts:[{text:question}]}],generationConfig:{candidateCount:1,maxOutputTokens:256,thinkingConfig:{thinkingLevel:'MINIMAL',includeThoughts:false}}}),
  });
  if(!response.ok||!response.headers.get('content-type')?.includes('application/json')||!response.body)return null;
  const reader=response.body.getReader();const chunks:Uint8Array[]=[];let size=0;
  for(;;){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>16384){await reader.cancel();return null;}chunks.push(value);}
  const decoded=providerSchema.safeParse(JSON.parse(Buffer.concat(chunks).toString('utf8')));
  if(!decoded.success)return null;
  const answer=decoded.data.candidates[0]!.content.parts[0]!.text.trim();
  return answer?{kind:'grounded',answer,mode:'gemini',sources:[]}:null;
 }catch{return null;}
}
