import {z} from 'zod';
import {assertOrigin,readJson,ok,failure,HttpError} from '../http';
import {PUBLIC_TOPICS} from './public-topics';
import type {ConceptControls} from '../concept-controls';
import {answerCanonicalTopic,answerEvergreenTopic,buildPublicPayload,askGeminiPublic,type GeminiConfig} from './public-gemini';
const input=z.object({topic:z.enum(PUBLIC_TOPICS),consent:z.literal(true)}).strict();
export function publicAiGuideHandler(deps:{limit:(req:Request)=>Promise<void|boolean>;controls:()=>Promise<ConceptControls|null>;modelConfig:()=>GeminiConfig|null;reserveBudget:()=>Promise<boolean>;fetcher?:typeof fetch}){
 return async(req:Request)=>{
  try{
   assertOrigin(req);
   const parsed=input.safeParse(await readJson(req,256));
   if(!parsed.success)throw new HttpError(400,'INPUT','Choose a supported public topic and confirm public-topic assistance.');
   const rateReady=await deps.limit(req);
   const topic=parsed.data.topic;
   const controls=rateReady===false?null:await deps.controls();
   if(!controls)return ok({...answerEvergreenTopic(topic),mode:'local'});
   const fallback=answerCanonicalTopic(topic,controls);
   const config=deps.modelConfig();
   if(fallback.kind==='grounded'&&config){
    try{
     const payload=buildPublicPayload(topic,controls);
     // Durable shared quota permission must succeed BEFORE any model request. No refund, retry or alternate model.
     if(payload&&await deps.reserveBudget()){
      const result=await askGeminiPublic(config,payload,deps.fetcher);if(result)return ok(result);
     }
    }catch{/* no budget/store/provider -> only local deterministic answer */}
   }
   return ok({...fallback,mode:'local'});
  }catch(error){return failure(error);}
 };
}
