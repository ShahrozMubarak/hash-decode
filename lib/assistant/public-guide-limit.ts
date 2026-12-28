import {consumeLimit,quota} from '../abuse';
import {HttpError} from '../http';
// All anonymous endpoints share the same fixed UTC-day network quota.
export async function limitMantaPublic(req:Request,limits={quota,consumeLimit}){
 try{
  if(!await limits.quota(req,'manta-public-daily',10,86400000))throw new HttpError(429,'RATE_LIMIT','You’ve used your 10 questions for today. Come back tomorrow!');
  if(!await limits.quota(req,'manta-public-minute',15,60000)||!await limits.consumeLimit('manta-public-guide-global',300,60000))throw new HttpError(429,'RATE_LIMIT','Manta is busy right now. Please try again shortly.');
  return true;
 }catch(error){if(error instanceof HttpError)throw error;throw new HttpError(503,'UNAVAILABLE','Manta is taking a little break. Please try again later.');}
}
