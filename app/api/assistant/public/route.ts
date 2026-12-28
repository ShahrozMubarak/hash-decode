import {publicGuideHandler} from '@/lib/assistant/public-handler';
import {readConceptControls} from '@/lib/concept-controls-data';
import {getDb} from '@/lib/db';
import {limitMantaPublic} from '@/lib/assistant/public-guide-limit';
export const runtime='nodejs';
export const dynamic='force-dynamic';
/** No chat threads or public access to owner routes. Limits persist in the existing rate-limit store. */
export const POST=publicGuideHandler({
 limit:limitMantaPublic,
 controls:async()=>{try{return await readConceptControls(await getDb());}catch{return null;}},
});
