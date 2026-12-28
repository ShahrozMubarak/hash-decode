import {getDb} from '../db';
import {eligibleGeneralQuestion} from './safety';
export type ReviewOutcome='answered'|'blocked'|'unavailable';
const retention=7*86400000;
let ttlReady:Promise<unknown>|null=null;
/** Store consenting, screened questions only; refused/private text is discarded. */
export async function recordMantaReview(question:string,outcome:ReviewOutcome){
 try{
  const db=await getDb(),collection=db.collection('mantaSafetyReviews');
  if(!ttlReady)ttlReady=collection.createIndex({expiresAt:1},{expireAfterSeconds:0}).catch(e=>{ttlReady=null;throw e;});
  await ttlReady;
  const now=new Date();await collection.insertOne({
    question:outcome!=='blocked'&&eligibleGeneralQuestion(question)?question.replace(/[\u0000-\u001f\u007f]/g,' ').slice(0,320):null,
    outcome,createdAt:now,expiresAt:new Date(now.getTime()+retention),
  });
 }catch{/* Review storage may fail safely; no raw visitor data is logged. */}
}
