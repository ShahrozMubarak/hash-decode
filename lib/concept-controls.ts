import { z } from 'zod';
import { studioProjects, type StudioProject } from './studio-projects';

export const conceptSlugs = ['cadillac-showroom', 'octo-hive'] as const;
export type ConceptSlug = typeof conceptSlugs[number];
export const conceptControlSchema = z.object({
  visible: z.boolean(),
  demoLinked: z.boolean(),
  summary: z.string().trim().max(600),
}).strict();
export const conceptControlUpdateSchema = conceptControlSchema.extend({ slug: z.enum(conceptSlugs) }).strict();
export type ConceptControl = z.infer<typeof conceptControlSchema>;
export type ConceptControls = Record<ConceptSlug, ConceptControl>;
const defaults = (): ConceptControl => ({ visible: true, demoLinked: true, summary: '' });
const hidden = (): ConceptControl => ({ visible: false, demoLinked: false, summary: '' });
export const defaultConceptControls = (): ConceptControls => ({ 'cadillac-showroom': defaults(), 'octo-hive': defaults() });
export const hiddenConceptControls = (): ConceptControls => ({ 'cadillac-showroom': hidden(), 'octo-hive': hidden() });
export const conceptSettingId = (slug: ConceptSlug) => 'studio-concept:' + slug;
export function isConceptSlug(slug: string): slug is ConceptSlug {
  return (conceptSlugs as readonly string[]).includes(slug);
}
export function conceptControlFor(controls: ConceptControls, slug: string): ConceptControl | undefined {
  return isConceptSlug(slug) ? controls[slug] : undefined;
}
export function conceptIsVisible(controls: ConceptControls, slug: string): boolean {
  return conceptControlFor(controls, slug)?.visible ?? true;
}
export function conceptDemoLinked(controls: ConceptControls, slug: string): boolean {
  const control = conceptControlFor(controls, slug);
  return Boolean(control?.visible && control.demoLinked);
}
/** Missing records retain the approved source presentation; invalid persisted records fail closed. */
export function resolveConceptControls(rows: readonly { id?: unknown; control?: unknown }[]): ConceptControls {
  const result = defaultConceptControls();
  for (const slug of conceptSlugs) {
    const matches = rows.filter(row => row.id === conceptSettingId(slug));
    if (!matches.length) continue;
    const checked = conceptControlSchema.safeParse(matches[0].control);
    result[slug] = matches.length === 1 && checked.success ? checked.data : hidden();
  }
  return result;
}
/** Presentation-only controls never replace fixed project or public-demo destinations. */
export function controlledStudioProjects(controls: ConceptControls, projects: readonly StudioProject[] = studioProjects): StudioProject[] {
  return projects.filter(project => !project.isUtility && conceptIsVisible(controls, project.slug)).map(project => {
    const summary = conceptControlFor(controls, project.slug)?.summary;
    return summary ? { ...project, desc: summary } : project;
  });
}
export function nextVisibleProject(controls: ConceptControls, slug: string, availableSlugs: readonly string[], projects: readonly StudioProject[] = studioProjects): StudioProject | undefined {
  const visible = controlledStudioProjects(controls, projects).filter(project => availableSlugs.includes(project.slug));
  const index = visible.findIndex(project => project.slug === slug);
  return index >= 0 && visible.length > 1 ? visible[(index + 1) % visible.length] : undefined;
}
