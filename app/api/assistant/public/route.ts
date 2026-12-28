import {publicGuideHandler} from '@/lib/assistant/public-handler';
import {readConceptControls} from '@/lib/concept-controls-data';
import {getDb} from '@/lib/db';
import {limitMantaPublic} from '@/lib/assistant/public-guide-limit';
import {consumeLimit} from '@/lib/abuse';
import {ok} from '@/lib/http';
import {recordMantaReview} from '@/lib/assistant/safety-review';
import {generalGeminiConfig,askGeminiGeneral,mantaFreeRegion,eligibleGeneralQuestion} from '@/lib/assistant/public-gemini';
export const runtime='nodejs';
export const dynamic='force-dynamic';
/** Public capability check; no key presence, IP, country or billing information returned. */
export function GET(req:Request){return ok({eligibleRegion:mantaFreeRegion(req,process.env),generalAvailable:Boolean(generalGeminiConfig(req,process.env))});}
/** No chat threads or public access to owner routes. Limits persist in the existing rate-limit store. */
export const POST=publicGuideHandler({
 limit:limitMantaPublic,
 review:recordMantaReview,
 generalAvailable:req=>Boolean(generalGeminiConfig(req,process.env)),
 controls:async()=>{try{return await readConceptControls(await getDb());}catch{return null;}},
 generalAnswer:async (question,req)=>{if(!eligibleGeneralQuestion(question))return null;const config=generalGeminiConfig(req,process.env);if(!config)return null;if(!await consumeLimit('manta-gemini-global-minute',5,60000)||!await consumeLimit('manta-gemini-global-day',100,86400000))return null;return askGeminiGeneral(config,question);},
});
