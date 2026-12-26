import type { Db } from 'mongodb';
import { ConfigurationError, getDb } from './db';
import { conceptSlugs, conceptSettingId, defaultConceptControls, hiddenConceptControls, resolveConceptControls, type ConceptControls, type ConceptSlug, type ConceptControl } from './concept-controls';

let cache: { controls: ConceptControls; expires: number } | null = null;
export function clearConceptControlsCache() { cache = null; }
export async function readConceptControls(db: Db): Promise<ConceptControls> {
  const rows = await db.collection<{ id: string; control: unknown }>('settings').find(
    { id: { $in: conceptSlugs.map(conceptSettingId) } },
    { projection: { _id: 0, id: 1, control: 1 } },
  ).toArray();
  return resolveConceptControls(rows);
}
export async function writeConceptControl(db: Db, slug: ConceptSlug, control: ConceptControl) {
  const id = conceptSettingId(slug);
  const now = new Date();
  await db.collection('settings').updateOne({ id }, {
    $set: { control, updatedAt: now },
    $setOnInsert: { id, createdAt: now },
  }, { upsert: true });
  clearConceptControlsCache();
}
export async function getPublicConceptControls(): Promise<ConceptControls> {
  if (cache && Date.now() < cache.expires) return cache.controls;
  try {
    const controls = await readConceptControls(await getDb());
    cache = { controls, expires: Date.now() + 30_000 };
    return controls;
  } catch (error) {
    // Standalone development preserves the approved sample concepts without a database.
    // In a deployed runtime, an unavailable/invalid store must not restore unpublished showcases.
    if (error instanceof ConfigurationError && error.message === 'Set MONGODB_URI.' && process.env.NODE_ENV !== 'production' && process.env.APP_ENV !== 'production' && process.env.VERCEL_ENV !== 'production') return defaultConceptControls();
    return hiddenConceptControls();
  }
}
