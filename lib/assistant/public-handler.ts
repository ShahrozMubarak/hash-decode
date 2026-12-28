import {z} from 'zod';
import {assertOrigin,readJson,ok,failure,HttpError} from '../http';
import {ASSISTANT_QUESTION_LIMIT,type AssistantAnswer} from './types';
import {containsSensitiveInput} from './safe-input';
import {unsafeMantaQuestion,eligibleGeneralQuestion,hasCodeOrAttachment,MANTA_UNSAFE_REPLY} from './safety';
import type {ReviewOutcome} from './safety-review';
const tooPrivate:AssistantAnswer={kind:'refusal',mode:'local',answer:'Let’s keep your personal details safe. Please leave out emails, passwords or private links and ask again.',sources:[]};
import {answerPublicQuestion,answerEvergreenQuestion,asksForPrivateData,publicRefusal} from './knowledge';
import type {ConceptControls} from '../concept-controls';
const publicInput=z.object({question:z.string().trim().min(1).max(ASSISTANT_QUESTION_LIMIT),generalConsent:z.literal(true).optional(),reviewConsent:z.literal(true).optional()}).strict();
type PublicDeps={limit:(req:Request)=>Promise<void|boolean>;controls:()=>Promise<ConceptControls|null>;generalAnswer?:(question:string,req:Request)=>Promise<AssistantAnswer|null>;generalAvailable?:(req:Request)=>boolean;review?:(question:string,outcome:ReviewOutcome)=>Promise<void>;};
export function publicGuideHandler(deps:PublicDeps){
 return async(req:Request)=>{
  try{
   assertOrigin(req);const parsed=publicInput.safeParse(await readJson(req,1536));
   if(!parsed.success)throw new HttpError(400,'INPUT','Send one short question.');
   const rateReady=await deps.limit(req);
   const {question}=parsed.data;
   const finish=async(answer:AssistantAnswer)=>{if(rateReady!==false&&parsed.data.reviewConsent&&deps.review){try{await deps.review(eligibleGeneralQuestion(question)&&answer.kind!=='refusal'?question:'',answer.kind==='refusal'?'blocked':answer.kind==='unavailable'?'unavailable':'answered');}catch{/* no review failure prevents a response */}}return ok(answer);};
   if(hasCodeOrAttachment(question))return finish({kind:'refusal',mode:'local',answer:'Please send a short plain-text question. Code, files, photos and screenshots aren’t accepted.',sources:[]});
   if(unsafeMantaQuestion(question))return finish({kind:'refusal',mode:'local',answer:MANTA_UNSAFE_REPLY,sources:[]});
   if(containsSensitiveInput(question))return finish(tooPrivate);
   if(asksForPrivateData(question))return finish({...publicRefusal,mode:'local'});
   const controls=rateReady===false?null:await deps.controls();
   const answer=controls?answerPublicQuestion(question,controls):answerEvergreenQuestion(question);
   if(answer.kind==='unavailable'&&eligibleGeneralQuestion(question)&&!parsed.data.generalConsent&&deps.generalAvailable?.(req)){
    throw new HttpError(428,'CONSENT_REQUIRED','Please check the 18+ consent box first for general AI questions.');
   }
   // General replies are opt-in, never receive database content, and remain behind the provider release gate.
   if(rateReady!==false&&parsed.data.generalConsent&&deps.generalAnswer&&answer.kind==='unavailable'&&eligibleGeneralQuestion(question)){
    try{const general=await deps.generalAnswer(question,req);if(general)return finish(general);}catch{/* Friendly local fallback; never log the question. */}
   }
   return finish({...answer,mode:'local'});
  }catch(error){return failure(error);}
 };
}
