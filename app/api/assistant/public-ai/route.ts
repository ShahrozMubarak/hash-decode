import {publicAiGuideHandler} from '@/lib/assistant/public-ai-handler';
import {readConceptControls} from '@/lib/concept-controls-data';
import {getDb} from '@/lib/db';
import {limitMantaPublic} from '@/lib/assistant/public-guide-limit';
import {consumeLimit} from '@/lib/abuse';
import {geminiConfig} from '@/lib/assistant/public-gemini';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const POST=publicAiGuideHandler({
 limit:limitMantaPublic,
 controls:async()=>{try{return await readConceptControls(await getDb());}catch{return null;}},
 modelConfig:()=>geminiConfig(process.env),
 // Atomic findOneAndUpdate counters from existing Mongo rate-limits; globally shared across instances.
 reserveBudget:async()=>await consumeLimit('manta-gemini-global-minute',5,60000)&&await consumeLimit('manta-gemini-global-day',100,86400000),
});
