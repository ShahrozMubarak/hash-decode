'use client';
import { conceptSlugs, type ConceptControls } from '@/lib/concept-controls';
import { studioProjects } from '@/lib/studio-projects';

type Props = { controls: ConceptControls; busy: boolean; onSave: (body: Record<string, unknown>) => Promise<void> };
export default function OwnerConceptControls({ controls, busy, onSave }: Props) {
  return <div className="owner-records">
    <section className="owner-card"><h2>Public showcase controls</h2><p>Manage the two public concept presentations, not their original standalone projects or private workspaces. Visibility controls the homepage, portfolio, case pages and related project notes. Demo links use only the fixed public sample destinations. Hiding links is not access control: embedded sample files remain accessible at their original public addresses.</p><p>Save each concept separately. Published changes may take up to five minutes to appear on cached pages.</p></section>
    {conceptSlugs.map(slug => {
      const control = controls[slug];
      const project = studioProjects.find(item => item.slug === slug);
      if (!control || !project) return null;
      return <section className="owner-card" key={slug}>
        <div className="owner-record-heading"><h2>{project.title}</h2><span className="owner-badge">{control.visible ? 'Published' : 'Hidden'}</span></div>
        <p>Demo links: {control.visible && control.demoLinked ? 'Shown' : 'Hidden'}</p>
        <form onSubmit={event => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          void onSave({ action: 'conceptControls', data: { slug, visible: fields.get('visible') === 'true', demoLinked: fields.get('demoLinked') === 'true', summary: String(fields.get('summary') ?? '') } });
        }}>
          <label>Show on the public site<select name="visible" defaultValue={String(control.visible)}><option value="true">Published</option><option value="false">Hidden</option></select></label>
          <label>Public demo links while visible<select name="demoLinked" defaultValue={String(control.demoLinked)}><option value="true">Shown</option><option value="false">Hidden</option></select></label>
          <label>Public summary (blank uses the approved project copy)<textarea name="summary" maxLength={600} rows={4} defaultValue={control.summary} placeholder={project.desc}/></label>
          <button disabled={busy}>{busy ? 'Saving…' : 'Save concept'}</button>
        </form>
        {control.visible && <a href={project.ctaHref} target="_blank" rel="noopener noreferrer">View public case study ↗</a>}
      </section>;
    })}
  </div>;
}
