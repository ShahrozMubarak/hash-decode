import {publicAiGuideHandler} from '@/lib/assistant/public-ai-handler';
import {readConceptControls} from '@/lib/concept-controls-data';
import {getDb} from '@/lib/db';
import {consumeLimit,enforceLimit} from '@/lib/abuse';
import {HttpError} from '@/lib/http';
import {geminiConfig} from '@/lib/assistant/public-gemini';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const POST=publicAiGuideHandler({
 limit:async req=>{try{await enforceLimit(req,'manta-public-guide',15,60000);if(!await consumeLimit('manta-public-guide-global',300,60000))throw new HttpError(429,'RATE_LIMIT','Please wait before trying again.');return true;}catch(error){if(error instanceof HttpError&&error.status===429)throw error;return false;}},
 controls:async()=>{try{return await readConceptControls(await getDb());}catch{return null;}},
 modelConfig:()=>geminiConfig(process.env),
 // Atomic findOneAndUpdate counters from existing Mongo rate-limits; globally shared across instances.
 reserveBudget:async()=>await consumeLimit('manta-gemini-global-minute',5,60000)&&await consumeLimit('manta-gemini-global-day',30,86400000),
});
