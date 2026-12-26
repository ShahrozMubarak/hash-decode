import { entries, type Entry } from './cms';
import { projectArticles, type ProjectArticle } from './project-articles';
import { getPublicConceptControls } from './concept-controls-data';
import { conceptIsVisible } from './concept-controls';

/** Preserve the published CMS feed and never expose its private/draft records.
 * A source article may use a distinct project-prefixed slug only. */
export async function publicPosts(): Promise<(Entry | ProjectArticle)[]> {
  const [cmsPosts, controls] = await Promise.all([entries('post'), getPublicConceptControls()]);
  const hiddenIds = new Set(projectArticles.filter(post => !conceptIsVisible(controls, post.projectSlug)).map(post => post.id));
  const visibleCmsPosts = cmsPosts.filter(post => !hiddenIds.has(post.id));
  const publishedIds = new Set(visibleCmsPosts.map(post => post.id));
  return [...projectArticles.filter(post => !hiddenIds.has(post.id) && !publishedIds.has(post.id)), ...visibleCmsPosts];
}
