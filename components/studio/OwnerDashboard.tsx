'use client';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { normalizeImagePath, projectSchema, founderSchema, postSchema, settingsSchema } from '@/lib/content-models';
import type { ConceptControls } from '@/lib/concept-controls';
import OwnerConceptControls from './OwnerConceptControls';
import OwnerOverview from './OwnerOverview';
type Row = Record<string, unknown>;
type View = 'overview' | 'inquiries' | 'projects' | 'concepts' | 'posts' | 'founders' | 'subscribers' | 'settings' | 'security' | 'manta';
const views: { id: View; label: string; icon: string }[] = [
  { id: 'overview', label: 'Overview', icon: 'O' }, { id: 'inquiries', label: 'Inbox', icon: 'I' }, { id: 'projects', label: 'Projects', icon: 'P' }, { id: 'concepts', label: 'Studio Concepts', icon: 'C' }, { id: 'posts', label: 'Blog', icon: 'B' }, { id: 'founders', label: 'Team', icon: 'T' }, { id: 'subscribers', label: 'Subscribers', icon: 'S' }, { id: 'settings', label: 'Settings', icon: 'C' }, { id: 'security', label: 'Security', icon: 'A' }, { id: 'manta', label: 'Manta safety', icon: 'M' },
];
const blank: Record<string, Row> = {
  projects: { slug: '', title: '', category: '', summary: '', challenge: '', solution: '', tech: '', result: '', url: '', image: '', art: 'grid', status: 'draft', position: 0, kind: 'Studio concept' },
  founders: { id: '', name: '', role: '', bio: '', image: '', url: '', skills: [], quote: '', position: 0, status: 'draft' },
  posts: { id: '', title: '', label: '', body: '', url: '', image: '', status: 'draft', publishAt: null },
  settings: { intro: '', about: '', contactEmail: '', availability: 'Unavailable', whatsapp: '', booking: '', instagram: '', facebook: '', youtube: '', tiktok: '', linkedin: '' },
};
const labels: Record<string, string> = { id: 'Address', slug: 'Address', tech: 'Technology', url: 'Website URL', image: 'Image URL', bio: 'Biography', body: 'Article text', label: 'Tag', publishAt: 'Publish date (ISO, optional)', contactEmail: 'Contact email', art: 'Cover illustration', kind: 'Project type', whatsapp: 'WhatsApp link', booking: 'Booking link', instagram: 'Instagram', facebook: 'Facebook', youtube: 'YouTube', tiktok: 'TikTok', linkedin: 'LinkedIn' };
const brandColor: Record<string, string> = { whatsapp: '#25D366', instagram: '#E4405F', facebook: '#1877F2', youtube: '#FF0000', tiktok: '#000000', linkedin: '#0A66C2', booking: '#0B1F3A' };
const brandInitial: Record<string, string> = { whatsapp: 'W', instagram: 'I', facebook: 'f', youtube: 'Y', tiktok: 'T', linkedin: 'in', booking: 'B' };
const options: Record<string, string[]> = { status: ['draft', 'published'], kind: ['Studio concept', 'Client project'], art: ['grid', 'orbit', 'relay'], availability: ['Taking new projects', 'Limited availability', 'Unavailable'] };
const string = (v: unknown) => String(v ?? '');
const descriptions: Record<View,string> = { overview:'Your studio at a glance.', inquiries:'Review and progress client inquiries.', projects:'Manage portfolio content and publishing.', concepts:'Manage public Octo Hive and showroom presentations.', posts:'Write, schedule and publish articles.', founders:'Maintain the studio team profiles.', subscribers:'Review newsletter subscriptions.', settings:'Website content and service configuration.', security:'Account protection, sessions and recent activity.', manta:'Consenting visitor questions and safety flags, kept for seven days.' };
function date(v: unknown) { return v ? new Date(String(v)).toLocaleString() : ''; }
export default function OwnerDashboard() {
  const [view, setView] = useState<View>('overview'), [data, setData] = useState<Row>({}), [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [notice, setNotice] = useState('');
  const [editor, setEditor] = useState<Row | null>(null), [isNew, setIsNew] = useState(false), [dirty, setDirty] = useState(false), [search, setSearch] = useState(''), [page, setPage] = useState(1);
  const [statusFilter,setStatusFilter]=useState('all'),[loadError,setLoadError]=useState(''),[expanded,setExpanded]=useState<string|null>(null);
  const loadSequence=useRef(0),editorHeading=useRef<HTMLHeadingElement>(null);
  const [rail, setRail] = useState(false), [drawer, setDrawer] = useState(false);
  const csrf = useRef('');
  useEffect(() => { try { setRail(localStorage.getItem('hd-admin-rail') === '1'); } catch {} }, []);
  useEffect(()=>{if(!drawer)return;const close=(event:KeyboardEvent)=>{if(event.key==='Escape')setDrawer(false);};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close);},[drawer]);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (dirty) { event.preventDefault(); event.returnValue = ''; } };
    window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  const load = useCallback(async () => {
    const sequence=++loadSequence.current;
    setLoading(true); setLoadError('');
    try {
      const session = await fetch('/api/session', { cache: 'no-store' });
      if (session.status === 401) { window.location.replace('/octo'); return; }
      const sessionBody = await session.json();
      if (!session.ok) throw Error(sessionBody.error?.message || 'Session unavailable.');
      csrf.current = sessionBody.data.csrf;
      const response = await fetch(`/api/admin?view=${view}&page=${page}`, { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw Error(result.error?.message || 'Unable to load this view.');
      if(sequence===loadSequence.current)setData(result.data);
    } catch (error) { if(sequence===loadSequence.current){setData({});setLoadError(error instanceof Error ? error.message : 'Unable to load.');} }
    finally { if(sequence===loadSequence.current)setLoading(false); }
  }, [view, page]);
  const invalidateLoad=useCallback(()=>{loadSequence.current++;},[]);
  useEffect(() => { void load(); return invalidateLoad; }, [load,invalidateLoad]);
  const editorOpen=editor!==null;
  useEffect(()=>{if(editorOpen)editorHeading.current?.focus();},[editorOpen]);
  async function action(body: Row, endpoint = '/api/admin'): Promise<Row> {
    setBusy(true); setNotice('');
    try {
      const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf.current }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) throw Error(result.error?.message || 'The change could not be saved.');
      return result.data as Row;
    } finally { setBusy(false); }
  }
  async function perform(body: Row) {
    try { const result = await action(body); setNotice(result.emailStatus ? `Email: ${result.emailStatus}. ${result.emailError || result.providerId || ''}` : 'Saved.'); await load(); }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Unable to save.'); }
  }
  function navigate(next: View) {
    if(next===view){setDrawer(false);return;}
    if (busy || (dirty && !window.confirm('Discard your unsaved changes?'))) return;
    loadSequence.current++; setLoading(true); setView(next); setEditor(null); setDirty(false); setSearch(''); setStatusFilter('all'); setExpanded(null); setNotice(''); setLoadError(''); setPage(1); setDrawer(false); setData({});
  }
  function edit(row: Row, create = false) {
    if(dirty&&!window.confirm('Discard your unsaved changes?'))return;
    const template = blank[view];
    setEditor(Object.fromEntries(Object.entries(template).map(([key, fallback]) => [key, row[key] ?? fallback])));
    setIsNew(create); setDirty(false);
  }
  async function save(event: FormEvent) {
    event.preventDefault(); if (!editor) return;
    try {
      const payload = { ...editor };
      if ('position' in payload) payload.position = Number(payload.position);
      if ('skills' in payload && typeof payload.skills === 'string') payload.skills = payload.skills.split(',').map(s => s.trim()).filter(Boolean);
      if ('publishAt' in payload) payload.publishAt = payload.publishAt ? new Date(String(payload.publishAt)).toISOString() : null;
      const schema=view==='projects'?projectSchema:view==='founders'?founderSchema:view==='posts'?postSchema:settingsSchema;
      const checked=schema.safeParse(payload);
      if(!checked.success){const issue=checked.error.issues[0];throw Error(`${labels[string(issue.path[0])]||string(issue.path[0])||'Record'}: ${issue.message}`);}
      await action(view === 'settings' ? { action: 'settings', data: payload } : { action: 'save', collection: view, data: payload, isNew });
      setDirty(false); setEditor(null); setNotice('Your changes are saved.'); await load();
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Unable to save.'); }
  }
  async function logout(all = false) {
    if(all&&!window.confirm('Sign out all active owner sessions?'))return;
    try { await action({ action: all ? 'logoutAll' : 'logout' }, '/api/session'); window.location.replace('/octo'); }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Sign-out failed.'); }
  }
  async function download() {
    if(!window.confirm('Download inquiry records to this device? The CSV contains client information.'))return;
    try {
      const result = await action({ action: 'export' });
      const url = URL.createObjectURL(new Blob([string(result.csv)], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a'); link.href = url; link.download = 'hashdecode-inquiries.csv'; link.click(); URL.revokeObjectURL(url);
      setNotice('Export downloaded. Limited to 5,000 records.');
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Export failed.'); }
  }
  const pageRows=(data.rows as Row[]|undefined)||[];
  const statuses=Array.from(new Set(pageRows.map(r=>string(r.status)).filter(Boolean))).sort();
  const rows=pageRows.filter(row=>(statusFilter==='all'||string(row.status)===statusFilter)&&[row.title,row.name,row.email,row.status,row.topic,row.category,row.role,row.label].some(value=>string(value).toLowerCase().includes(search.trim().toLowerCase())));
  function movePage(next:number){if(busy||(dirty&&!window.confirm('Discard unsaved changes?')))return;setEditor(null);setDirty(false);setExpanded(null);setStatusFilter('all');setPage(next);}
  return <div className={`owner-workspace ${rail ? 'owner-rail' : ''}`}>
    <aside className={`owner-sidebar ${drawer ? 'is-open' : ''}`}><a href="/" className="owner-brand">{rail ? 'HD' : 'Hash Decode'}</a><p className="owner-sidebar-label">Owner workspace</p><nav aria-label="Workspace">{views.map(item => <button key={item.id} aria-current={view === item.id ? 'page' : undefined} title={item.label} onClick={() => navigate(item.id)}><span aria-hidden="true">{item.icon}</span><span className="owner-nav-label">{item.label}</span></button>)}</nav><button className="owner-collapse" onClick={() => { setRail(!rail); localStorage.setItem('hd-admin-rail', !rail ? '1' : '0'); }}>{rail ? 'Expand' : 'Collapse sidebar'}</button><button onClick={() => void logout()}>Sign out</button></aside>
    <div className="owner-content"><header className="owner-topbar"><button className="owner-menu" onClick={() => setDrawer(!drawer)} aria-expanded={drawer}>Menu</button><span>Octo / <strong>{views.find(item => item.id === view)?.label}</strong></span><a href="/" target="_blank" rel="noopener noreferrer">View site ↗</a></header>
    <div className="owner-body"><div className="octo-heading"><div><p className="eyebrow">Octo · Studio workspace</p><h1>{views.find(item => item.id === view)?.label}</h1><p className="octo-description">{descriptions[view]}</p></div><button className="owner-secondary" disabled={loading||busy} onClick={()=>void load()}>Refresh</button></div>
    {notice && <div className="owner-notice" role="status">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss notification">×</button></div>}
    {(view === 'security' || view === 'inquiries') && <section className="owner-card">
      <h2>Verify sensitive actions</h2><p>Use a fresh authenticator code before changing your password or exporting records. Verification lasts 15 minutes.</p>
      <form onSubmit={async e => { e.preventDefault(); const form=e.currentTarget; const code=String(new FormData(form).get('code')||''); try { await action({action:'reauth',code}); form.reset(); setNotice('Verification complete.'); } catch (error) { form.reset(); setNotice(error instanceof Error?error.message:'Verification failed.'); } }}>
        <label>Authenticator code<input name="code" type="password" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required/></label>
        <button disabled={busy}>Verify</button>
      </form>
    </section>}
    {loading ? <div className="owner-loading" role="status">Loading your workspace…</div> : loadError ? <section className="owner-card" role="alert"><h2>Workspace unavailable</h2><p>{loadError}</p><button onClick={()=>void load()}>Try again</button></section> : <>
      {view === 'overview' && <OwnerOverview data={data} navigate={navigate}/>}
      {['projects', 'posts', 'founders', 'inquiries', 'subscribers'].includes(view) && <><div className="owner-tools"><input aria-label="Search this page" placeholder="Search this page…" value={search} onChange={e => setSearch(e.target.value)}/><select aria-label="Filter status on this page" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="all">All statuses</option>{statuses.map(status=><option key={status}>{status}</option>)}</select><span className="octo-filter-count">{rows.length} of {pageRows.length} on this page</span>{blank[view] && <button onClick={() => edit(blank[view], true)}>Create {view === 'posts' ? 'post' : view === 'founders' ? 'team member' : 'project'}</button>}{view === 'inquiries' && <button onClick={() => void download()}>Export CSV</button>}</div>
      <div className="owner-records">{rows.length ? rows.map((row, index) => <article className="owner-card" key={string(row.id || row.slug || row.email || index)}><div className="owner-record-heading"><h2>{string(row.title || row.name || row.email)}</h2><span className="owner-badge">{string(row.status)}</span></div>
      {view === 'inquiries' ? <><p>{string(row.topic)} · {string(row.budget)}</p><button className="owner-secondary" aria-expanded={expanded===string(row.id)} onClick={()=>setExpanded(expanded===string(row.id)?null:string(row.id))}>{expanded===string(row.id)?'Close inquiry':'View inquiry'}</button>{expanded===string(row.id)&&<div className="octo-inquiry-detail"><a href={`mailto:${string(row.email)}`}>{string(row.email)}</a><p className="owner-preserve">{string(row.brief)}</p><small>{date(row.createdAt)}</small><p>Email: {string(row.emailStatus || 'unknown')} {string(row.emailError)}</p><button disabled={busy} onClick={() => {if(window.confirm('Resend the inquiry email?'))void perform({ action:'resend', id:row.id });}}>Resend email</button><form onSubmit={e => { e.preventDefault(); void perform({ action: 'inquiry', id: row.id, ...Object.fromEntries(new FormData(e.currentTarget)) }); }}><label>Status<select name="status" defaultValue={string(row.status)}>{['new', 'contacted', 'qualified', 'won', 'lost'].map(s => <option key={s}>{s}</option>)}</select></label><label>Internal notes<textarea name="notes" defaultValue={string(row.notes)} maxLength={4000}/></label><button disabled={busy}>Save inquiry</button></form></div>}</> : <p>{string(row.summary || row.role || row.label || date(row.createdAt))}</p>}
      {blank[view] && <button onClick={() => edit(row)}>Edit</button>}{view !== 'subscribers' && <button disabled={busy} className="owner-secondary" onClick={() => { if (window.confirm('Archive this record? It will remain in the database.')) void perform({ action: 'archive', collection: view, id: row.id || row.slug }); }}>Archive</button>}</article>) : <div className="owner-card"><h2>No records to show</h2><p>{search ? 'Try another search.' : 'Your saved records will appear here.'}</p></div>}</div>
      <div className="owner-tools"><button disabled={page === 1} onClick={() => movePage(page - 1)}>Previous</button><span>Page {page} · {string(data.total)} records</span><button disabled={page * 50 >= Number(data.total || 0)} onClick={() => movePage(page + 1)}>Next</button></div></>}
      {view === 'manta' && <section className="owner-card"><h2>Recent Manta safety review</h2><p>Only consented, screened question text is shown. Blocked/private text is discarded. Records expire after seven days.</p>{(data.rows as Row[] || []).length?(data.rows as Row[]).map((row,i)=><article key={i} className="owner-card"><strong>{string(row.outcome)}</strong><p>{string(row.question || 'Question text withheld for safety.')}</p><small>{date(row.createdAt)}</small></article>):<p>No reviewed questions yet.</p>}</section>}
      {view === 'concepts' && data.controls != null && <OwnerConceptControls controls={data.controls as ConceptControls} busy={busy} onSave={perform}/>}
      {view === 'settings' && <section className="owner-card"><h2>Site and email</h2><p>Email configured: {data.emailConfigured ? 'Yes' : 'No — add the required environment variables in DEPLOY.md.'}</p><button onClick={() => edit((data.site as Row) || blank.settings)}>Edit site settings</button><button disabled={busy} onClick={() => {if(window.confirm('Send a real configuration test email?'))void perform({action:'testEmail'});}}>Send test email</button><button onClick={async () => { try { const r = await fetch('/api/admin?view=health', { cache: 'no-store' }); const j = await r.json(); if (!r.ok) throw Error(j.error?.message); setNotice(`Database: ${j.data.database}; connected: ${j.data.connected}. Counts: ${JSON.stringify(j.data.counts)}`); } catch { setNotice('Health check failed.'); } }}>Check connection</button></section>}
      {view === 'security' && <><section className="owner-card"><h2>Owner Security</h2><p>Update your owner password or manage active sessions.</p><form onSubmit={async e => { e.preventDefault(); if(!window.confirm('Change the owner password and sign out all sessions?'))return;try { await action({ action: 'password', ...Object.fromEntries(new FormData(e.currentTarget)) }); window.location.replace('/octo'); } catch (error) { setNotice(error instanceof Error ? error.message : 'Password change failed.'); } }}><label>New password<input name="password" type="password" autoComplete="new-password" minLength={14} maxLength={256} required/></label><button disabled={busy}>Change password and sign out</button></form></section>
      <section className="owner-card"><h2>Active sessions</h2>{(data.sessions as Row[] || []).map(row => <div key={string(row.tokenHash)}><p>{row.current ? 'This session' : 'Owner session'} · Last active {date(row.lastSeenAt)}</p><button disabled={busy} onClick={() => {if(window.confirm('Revoke this owner session?'))void perform({action:'revokeSession',tokenHash:row.tokenHash});}}>Revoke</button></div>)}<button onClick={() => void logout(true)}>Sign out everywhere</button></section><section className="owner-card"><h2>Audit log</h2>{(data.logs as Row[] || []).map((row, i) => <p key={i}>{string(row.action).replaceAll('_', ' ')} · {string(row.target)}<small>{date(row.createdAt)} · Request {string(row.requestId)}</small></p>)}</section></>}
      {editor && <section className="owner-card owner-editor" aria-label="Record editor">
        <h2 ref={editorHeading} tabIndex={-1}>{isNew ? 'Create record' : 'Edit record'}</h2>
        <form onSubmit={save}>
          {Object.entries(editor).map(([key, value]) => (
            <div key={key} className="owner-field-group" style={{ marginBottom: '14px' }}>
              <label className="owner-field">
                <span className="owner-field-badge">{brandColor[key] ? <span className="owner-brand-mark" style={{ background: brandColor[key] }}>{brandInitial[key]}</span> : ''}</span>
                {labels[key] || key[0].toUpperCase() + key.slice(1)}
                {options[key] ? (
                  <select value={string(value)} onChange={e => { setEditor({ ...editor, [key]: e.target.value }); setDirty(true); }}>
                    {options[key].map(option => <option key={option}>{option}</option>)}
                  </select>
                ) : ['body', 'bio', 'about', 'brief', 'summary', 'challenge', 'solution', 'result'].includes(key) ? (
                  <textarea value={string(value)} rows={key === 'body' ? 16 : 4} onChange={e => { setEditor({ ...editor, [key]: e.target.value }); setDirty(true); }}/>
                ) : (
                  <input
                    type={key === 'position' ? 'number' : 'text'}
                    value={Array.isArray(value) ? value.join(', ') : string(value)}
                    disabled={!isNew && (key === 'id' || key === 'slug')}
                    placeholder={key === 'image' ? 'e.g. /team/foolisharc.jpeg or https://...' : ''}
                    onChange={e => { setEditor({ ...editor, [key]: e.target.value }); setDirty(true); }}
                  />
                )}
              </label>

              {key === 'image' && (
                <div style={{ marginTop: '8px' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '12px', color: '#475569', fontWeight: 600 }}>Quick select uploaded pics:</span>
                    {[
                      { name: 'foolisharc', path: '/team/foolisharc.jpeg' },
                      { name: 'hashdecode', path: '/team/hashdecode.jpeg' },
                      { name: 'shahroz', path: '/team/shahroz.jpeg' },
                      { name: 'junaid', path: '/team/junaid.jpeg' },
                      { name: 'shahmeer', path: '/team/shahmeer.jpeg' },
                      { name: 'fawad', path: '/team/fawad.jpeg' },
                    ].map(pic => (
                      <button
                        type="button"
                        key={pic.path}
                        className="owner-secondary"
                        style={{ fontSize: '11px', padding: '3px 8px', borderRadius: '999px', cursor: 'pointer' }}
                        onClick={() => { setEditor({ ...editor, image: pic.path }); setDirty(true); }}
                      >
                        {pic.name}
                      </button>
                    ))}
                  </div>

                  {Boolean(value) && (
                    <div style={{ background: '#f8fafc', padding: '10px', borderRadius: '12px', border: '1px solid #cbd5e1', maxWidth: '360px' }}>
                      <span style={{ display: 'block', fontSize: '11px', color: '#64748b', marginBottom: '6px', fontWeight: 600 }}>Project Image Preview:</span>
                      <img
                        src={normalizeImagePath(string(value))}
                        alt="Project image preview"
                        style={{ width: '100%', height: '180px', objectFit: 'cover', borderRadius: '8px', display: 'block', background: '#0B1F3A' }}
                        onError={(e) => {
                          const target = e.currentTarget;
                          target.style.display = 'none';
                          const errNotice = target.parentElement?.querySelector('.preview-error');
                          if (errNotice) (errNotice as HTMLElement).style.display = 'block';
                        }}
                        onLoad={(e) => {
                          const target = e.currentTarget;
                          target.style.display = 'block';
                          const errNotice = target.parentElement?.querySelector('.preview-error');
                          if (errNotice) (errNotice as HTMLElement).style.display = 'none';
                        }}
                      />
                      <span className="preview-error" style={{ display: 'none', color: '#b91c1c', fontSize: '12px', marginTop: '4px' }}>
                        Image failed to load. Check path or URL.
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
          <p>{view === 'posts' ? 'Article text renders safely as text blocks and fenced code. Use draft until ready. A future publish date delays public visibility.' : 'Image URLs must point to raster images. Leave the team image blank to use initials.'}</p>
          <button disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
          <button type="button" className="owner-secondary" onClick={() => { if (!dirty || window.confirm('Discard unsaved changes?')) { setEditor(null); setDirty(false); } }}>Cancel</button>
        </form>
      </section>}
    </>}
    </div></div>
  </div>;
}
