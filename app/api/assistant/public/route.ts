import {publicGuideHandler} from '@/lib/assistant/public-handler';
import {readConceptControls} from '@/lib/concept-controls-data';
import {getDb} from '@/lib/db';
import {consumeLimit,enforceLimit} from '@/lib/abuse';
import {HttpError} from '@/lib/http';
export const runtime='nodejs';
export const dynamic='force-dynamic';
/** No chat threads or public access to owner routes. Limits persist in the existing rate-limit store. */
export const POST=publicGuideHandler({
 limit:async req=>{try{await enforceLimit(req,'manta-public-guide',15,60000);if(!await consumeLimit('manta-public-guide-global',300,60000))throw new HttpError(429,'RATE_LIMIT','Please wait before trying again.');return true;}catch(error){if(error instanceof HttpError&&error.status===429)throw error;return false;}},
 controls:async()=>{try{return await readConceptControls(await getDb());}catch{return null;}},
});
