import {z} from 'zod';
import {assertOrigin,readJson,ok,failure,HttpError} from '../http';
import {ASSISTANT_QUESTION_LIMIT,type AssistantAnswer} from './types';
import {containsSensitiveInput} from './safe-input';
const tooPrivate:AssistantAnswer={kind:'refusal',mode:'local',answer:'Let’s keep your personal details safe. Please leave out emails, passwords or private links and ask again.',sources:[]};
import {answerPublicQuestion,answerEvergreenQuestion,asksForPrivateData,publicRefusal} from './knowledge';
import type {ConceptControls} from '../concept-controls';
const publicInput=z.object({question:z.string().trim().min(1).max(ASSISTANT_QUESTION_LIMIT),generalConsent:z.literal(true).optional()}).strict();
type PublicDeps={limit:(req:Request)=>Promise<void|boolean>;controls:()=>Promise<ConceptControls|null>;generalAnswer?:(question:string,req:Request)=>Promise<AssistantAnswer|null>;};
export function publicGuideHandler(deps:PublicDeps){
 return async(req:Request)=>{
  try{
   assertOrigin(req);const parsed=publicInput.safeParse(await readJson(req,1536));
   if(!parsed.success)throw new HttpError(400,'INPUT','Send one short question.');
   const rateReady=await deps.limit(req);
   const {question}=parsed.data;
   if(containsSensitiveInput(question))return ok(tooPrivate);
   if(asksForPrivateData(question))return ok({...publicRefusal,mode:'local'});
   const controls=rateReady===false?null:await deps.controls();
   const answer=controls?answerPublicQuestion(question,controls):answerEvergreenQuestion(question);
   // General replies are opt-in, never receive database content, and remain behind the provider release gate.
   if(rateReady!==false&&parsed.data.generalConsent&&deps.generalAnswer&&answer.kind==='unavailable'){
    try{const general=await deps.generalAnswer(question,req);if(general)return ok(general);}catch{/* Friendly local fallback; never log the question. */}
   }
   return ok({...answer,mode:'local'});
  }catch(error){return failure(error);}
 };
}
