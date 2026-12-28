import {consumeLimit,quota} from '../abuse';
import {HttpError} from '../http';
import {isIP} from 'node:net';
import {sha256} from '../security-crypto.mjs';
// All anonymous endpoints share the same fixed UTC-day network quota.
export async function limitMantaPublic(req:Request,limits={quota,consumeLimit},env:NodeJS.ProcessEnv=process.env){
 try{
  // On hosted Vercel use its platform-forwarded network ID; never let a public
  // request select its bucket using Cloudflare or generic forwarding headers.
  const networkQuota=(scope:string,max:number,period:number)=>{
   if(env.VERCEL!=='1')return limits.quota(req,scope,max,period);
   const ip=req.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim()||'';
   if(!isIP(ip))throw new HttpError(503,'UNAVAILABLE','Manta is taking a little break. Please try again later.');
   return limits.consumeLimit(scope+':'+sha256(ip),max,period);
  };
  if(!await networkQuota('manta-public-minute',15,60000)||!await limits.consumeLimit('manta-public-guide-global',300,60000))throw new HttpError(429,'RATE_LIMIT','Manta is busy right now. Please try again shortly.');
  if(!await limits.consumeLimit('manta-public-shared-day',100,86400000))throw new HttpError(429,'DAILY_LIMIT','Manta has answered 100 questions today. Please come back tomorrow.');
  return true;
 }catch(error){if(error instanceof HttpError)throw error;throw new HttpError(503,'UNAVAILABLE','Manta is taking a little break. Please try again later.');}
}
