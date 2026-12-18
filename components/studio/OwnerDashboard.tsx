'use client';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { LayoutDashboard, Inbox, PanelsTopLeft, Newspaper, Users, Mail, Settings, Shield, type LucideIcon } from 'lucide-react';
import { normalizeImagePath } from '@/lib/content-models';
import ThemeControl from './ThemeControl';
import { showToast } from './ToastManager';
type Row = Record<string, unknown>;
type View = 'overview' | 'inquiries' | 'projects' | 'posts' | 'founders' | 'subscribers' | 'settings' | 'security';
const views: { id: View; label: string; icon: LucideIcon }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard }, { id: 'inquiries', label: 'Inbox', icon: Inbox }, { id: 'projects', label: 'Projects', icon: PanelsTopLeft }, { id: 'posts', label: 'Blog', icon: Newspaper }, { id: 'founders', label: 'Team', icon: Users }, { id: 'subscribers', label: 'Subscribers', icon: Mail }, { id: 'settings', label: 'Settings', icon: Settings }, { id: 'security', label: 'Security', icon: Shield },
];
const blank: Record<string, Row> = {
  projects: { slug: '', title: '', category: '', summary: '', challenge: '', solution: '', tech: '', result: '', url: '', image: '', art: 'grid', status: 'draft', position: 0, kind: 'Studio concept' },
  founders: { id: '', name: '', role: '', bio: '', image: '', url: '', skills: [], quote: '', position: 0, status: 'draft' },
  posts: { id: '', title: '', label: '', body: '', url: '', image: '', status: 'draft', publishAt: null },
  settings: { intro: '', about: '', contactEmail: '', availability: 'Unavailable', whatsapp: '', booking: '', instagram: '', facebook: '', youtube: '', tiktok: '', linkedin: '' },
};
const labels: Record<string, string> = { position: 'Display order (lowest first)', skills: 'Skills (comma separated)', id: 'Address', slug: 'Address', tech: 'Technology', url: 'Website URL', image: 'Image URL', bio: 'Biography', body: 'Article text', label: 'Tag', publishAt: 'Publish date (ISO, optional)', contactEmail: 'Contact email', art: 'Cover illustration', kind: 'Project type', whatsapp: 'WhatsApp link', booking: 'Booking link', instagram: 'Instagram', facebook: 'Facebook', youtube: 'YouTube', tiktok: 'TikTok', linkedin: 'LinkedIn' };
const brandColor: Record<string, string> = { whatsapp: '#25D366', instagram: '#E4405F', facebook: '#1877F2', youtube: '#FF0000', tiktok: '#000000', linkedin: '#0A66C2', booking: '#0B1F3A' };
const brandInitial: Record<string, string> = { whatsapp: 'W', instagram: 'I', facebook: 'f', youtube: 'Y', tiktok: 'T', linkedin: 'in', booking: 'B' };
const options: Record<string, string[]> = { status: ['draft', 'published'], kind: ['Studio concept', 'Client project'], art: ['grid', 'orbit', 'relay'], availability: ['Taking new projects', 'Limited availability', 'Unavailable'] };
const string = (v: unknown) => String(v ?? '');
function date(v: unknown) { return v ? new Date(String(v)).toLocaleString() : ''; }
export default function OwnerDashboard() {
  const [view, setView] = useState<View>('overview'), [data, setData] = useState<Row>({}), [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [notice, setNotice] = useState('');
  const [editor, setEditor] = useState<Row | null>(null), [isNew, setIsNew] = useState(false), [dirty, setDirty] = useState(false), [search, setSearch] = useState(''), [page, setPage] = useState(1);
  const [rail, setRail] = useState(false), [drawer, setDrawer] = useState(false);
  const request = useRef(0), writing = useRef(false), revision = useRef(0);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (editor && !dialog.current?.open) dialog.current?.showModal();
  }, [editor]);
  function closeEditor() {
    if (writing.current || (dirty && !window.confirm('Discard unsaved changes?'))) return;
    setDirty(false); setEditor(null); setNotice('');
  }
  useEffect(() => {
    if (!notice || editor) return;
    const success = /saved|downloaded/i.test(notice);
    showToast({ type: success ? 'success' : /fail|unable|error|conflict|changed or was archived/i.test(notice) ? 'error' : 'info', message: notice });
  }, [notice, editor]);
  const csrf = useRef('');
  useEffect(() => { try { setRail(localStorage.getItem('hd-admin-rail') === '1'); } catch {} }, []);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (dirty) { event.preventDefault(); event.returnValue = ''; } };
    window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  const load = useCallback(async () => {
    const current = ++request.current;
    setLoading(true);
    try {
      const session = await fetch('/api/session', { cache: 'no-store' });
      if (session.status === 401) { window.location.replace('/shahroz'); return; }
      const sessionBody = await session.json();
      if (!session.ok) throw Error(sessionBody.error?.message || 'Session unavailable.');
      if (request.current !== current) return;
      csrf.current = sessionBody.data.csrf;
      const response = await fetch(`/api/admin?view=${view}&page=${page}`, { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw Error(result.error?.message || 'Unable to load this view.');
      if (request.current === current) setData(result.data);
    } catch (error) { if (request.current === current) { setData({}); setNotice(error instanceof Error ? error.message : 'Unable to load.'); } }
    finally { if (request.current === current) setLoading(false); }
  }, [view, page]);
  useEffect(() => { void load(); return () => { request.current++; }; }, [load]);
  async function action(body: Row, endpoint = '/api/admin'): Promise<Row> {
    if (writing.current) throw Error('Please wait for the current change.');
    writing.current = true;
    setBusy(true); setNotice('');
    try {
      const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf.current }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) throw Error(result.error?.message || 'The change could not be saved.');
      return result.data as Row;
    } finally { writing.current = false; setBusy(false); }
  }
  async function perform(body: Row) {
    try { const result = await action(body); setNotice(result.emailStatus ? `Email: ${result.emailStatus}. ${result.emailError || result.providerId || ''}` : 'Saved.'); await load(); }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Unable to save.'); }
  }
  function navigate(next: View) {
    if (writing.current) return;
    if (next === view && page === 1) { setDrawer(false); return; }
    if (dirty && !window.confirm('Discard your unsaved changes?')) return;
    setLoading(true);
    setView(next); setEditor(null); setDirty(false); setSearch(''); setNotice(''); setPage(1); setDrawer(false); setData({});
  }
  function edit(row: Row, create = false) {
    revision.current = Number(row.revision ?? 0);
    setNotice('');
    const template = blank[view];
    if (create && view === 'founders') {
      const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), byte => byte.toString(16).padStart(2, '0')).join('');
      row = { ...row, id: 'member-' + id };
    }
    setEditor(Object.fromEntries(Object.entries(template).map(([key, fallback]) => [key, row[key] ?? fallback])));
    setIsNew(create); setDirty(false);
  }
  async function save(event: FormEvent) {
    event.preventDefault(); if (!editor || writing.current) return;
    try {
      const payload = { ...editor };
      if ('position' in payload) payload.position = Number(payload.position);
      if ('skills' in payload && typeof payload.skills === 'string') payload.skills = payload.skills.split(',').map(s => s.trim()).filter(Boolean);
      if ('publishAt' in payload) payload.publishAt = payload.publishAt ? new Date(String(payload.publishAt)).toISOString() : null;
      await action(view === 'settings' ? { action: 'settings', data: payload } : { action: 'save', collection: view, data: payload, revision: revision.current, isNew });
      setDirty(false); setEditor(null); setNotice('Your changes are saved.'); await load();
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Unable to save.'); }
  }
  async function logout(all = false) {
    try { await action({ action: all ? 'logoutAll' : 'logout' }, '/api/session'); window.location.replace('/shahroz'); }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Sign-out failed.'); }
  }
  async function download() {
    try {
      const result = await action({ action: 'export' });
      const url = URL.createObjectURL(new Blob([string(result.csv)], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a'); link.href = url; link.download = 'hashdecode-inquiries.csv'; link.click(); URL.revokeObjectURL(url);
      setNotice('Export downloaded. Limited to 5,000 records.');
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Export failed.'); }
  }
  const rows = ((data.rows as Row[] | undefined) || []).filter(row => [row.title, row.name, row.email, row.status, row.role, row.id].some(value => string(value).toLowerCase().includes(search.toLowerCase())));
  return <div className={`owner-workspace ${rail ? 'owner-rail' : ''}`}>
    <aside className={`owner-sidebar ${drawer ? 'is-open' : ''}`}><a href="/" className="owner-brand">{rail ? 'HD' : 'Hash Decode'}</a><p className="owner-sidebar-label">Owner workspace</p><nav aria-label="Workspace">{views.map(item => <button key={item.id} disabled={busy} aria-label={item.label} aria-current={view === item.id ? 'page' : undefined} title={item.label} onClick={() => navigate(item.id)}><item.icon size={18} aria-hidden="true"/><span className="owner-nav-label">{item.label}</span></button>)}</nav><button className="owner-collapse" onClick={() => { setRail(!rail); localStorage.setItem('hd-admin-rail', !rail ? '1' : '0'); }}>{rail ? 'Expand' : 'Collapse sidebar'}</button><button onClick={() => void logout()}>Sign out</button></aside>
    <div className="owner-content"><header className="owner-topbar"><button className="owner-menu" onClick={() => setDrawer(!drawer)} aria-expanded={drawer}>Menu</button><span>Workspace / <strong>{views.find(item => item.id === view)?.label}</strong></span><ThemeControl/><a href="/" target="_blank" rel="noopener noreferrer">View site ↗</a></header>
    <div className="owner-body"><p className="eyebrow">Your studio</p><h1>{views.find(item => item.id === view)?.label}</h1>
    {!editor && notice && !/saved|downloaded/i.test(notice) && <div className="owner-notice" role="status">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss notification">×</button></div>}
    {loading ? <div className="owner-loading" role="status">Loading your workspace…</div> : <>
      {view === 'overview' && <><div className="owner-stats">{Object.entries((data.counts as Row) || {}).map(([label, value]) => <article className="owner-card" key={label}><p>{label}</p><strong>{String(value)}</strong></article>)}</div><div className="owner-columns"><section className="owner-card"><h2>Needs attention</h2>{(data.attention as Row[] || []).length ? (data.attention as Row[]).map((r, i) => <p key={i}>{string(r.name)} · {string(r.topic)}<small>Email: {string(r.emailStatus)}</small></p>) : <p>No inquiries need attention.</p>}<button onClick={() => navigate('inquiries')}>Open inbox</button></section><section className="owner-card"><h2>Recent activity</h2>{(data.activity as Row[] || []).length ? (data.activity as Row[]).map((r, i) => <p key={i}>{string(r.action).replaceAll('_', ' ')}<small>{date(r.createdAt)}</small></p>) : <p>Activity appears as you use the workspace.</p>}</section></div></>}
      {['projects', 'posts', 'founders', 'inquiries', 'subscribers'].includes(view) && <><div className="owner-tools"><input aria-label="Search this page" placeholder="Search this page…" value={search} onChange={e => setSearch(e.target.value)}/>{blank[view] && <button disabled={busy} onClick={() => edit(blank[view], true)}>Create {view === 'posts' ? 'post' : view === 'founders' ? 'team member' : 'project'}</button>}{view === 'inquiries' && <button onClick={() => void download()}>Export CSV</button>}</div>
      <div className={view === "founders" ? "owner-records team-records" : "owner-records"}>{rows.length ? rows.map((row, index) => <article className="owner-card" key={string(row.id || row.slug || row.email || index)}>{view === 'founders' && <div className="team-identity">
        {row.image ? <img src={normalizeImagePath(string(row.image))} alt="" width="54" height="54" loading="lazy"/> : <b>{string(row.name).slice(0,1)}</b>}
        <small>{string(row.id)}</small>
      </div>}<div className="owner-record-heading"><h2>{string(row.title || row.name || row.email)}</h2><span className="owner-badge">{string(row.status)}</span></div>
      {view === 'inquiries' ? <><a href={`mailto:${string(row.email)}`}>{string(row.email)}</a><p>{string(row.topic)} · {string(row.budget)}</p><p className="owner-preserve">{string(row.brief)}</p><small>{date(row.createdAt)}</small><p>Email: {string(row.emailStatus || 'unknown')} {string(row.emailError)}</p><button disabled={busy} onClick={() => void perform({ action: 'resend', id: row.id })}>Resend email</button><form onSubmit={e => { e.preventDefault(); void perform({ action: 'inquiry', id: row.id, ...Object.fromEntries(new FormData(e.currentTarget)) }); }}><label>Status<select name="status" defaultValue={string(row.status)}>{['new', 'contacted', 'qualified', 'won', 'lost'].map(s => <option key={s}>{s}</option>)}</select></label><label>Internal notes<textarea name="notes" defaultValue={string(row.notes)} maxLength={4000}/></label><button disabled={busy}>Save inquiry</button></form></> : <p>{string(row.summary || row.role || row.label || date(row.createdAt))}</p>}
      {blank[view] && <button disabled={busy} onClick={() => edit(row)}>Edit</button>}{view !== 'subscribers' && <button disabled={busy} className="owner-secondary" onClick={() => { if (window.confirm('Archive '+string(row.name || row.title || row.email || 'this record')+'? It will remain in the database.')) void perform({ action: 'archive', collection: view, id: row.id || row.slug, revision: row.revision ?? 0 }); }}>Archive</button>}</article>) : <div className="owner-card"><h2>No records to show</h2><p>{search ? 'Try another search.' : 'Your saved records will appear here.'}</p></div>}</div>
      <div className="owner-tools"><button disabled={busy || page === 1} onClick={() => { setLoading(true); setPage(page - 1); }}>Previous</button><span>Page {page} · {string(data.total)} records</span><button disabled={busy || page * 50 >= Number(data.total || 0)} onClick={() => { setLoading(true); setPage(page + 1); }}>Next</button></div></>}
      {view === 'settings' && <section className="owner-card"><h2>Site and email</h2><p>Email configured: {data.emailConfigured ? 'Yes' : 'No — add the required environment variables in DEPLOY.md.'}</p><button disabled={busy} onClick={() => edit((data.site as Row) || blank.settings)}>Edit site settings</button><button disabled={busy} onClick={() => void perform({ action: 'testEmail' })}>Send test email</button><button onClick={async () => { try { const r = await fetch('/api/admin?view=health', { cache: 'no-store' }); const j = await r.json(); if (!r.ok) throw Error(j.error?.message); setNotice(`Database: ${j.data.database}; connected: ${j.data.connected}. Counts: ${JSON.stringify(j.data.counts)}`); } catch { setNotice('Health check failed.'); } }}>Check connection</button></section>}
      {view === 'security' && <><section className="owner-card"><h2>Owner Security</h2><p>Update your owner password or manage active sessions.</p><form onSubmit={async e => { e.preventDefault(); try { await action({ action: 'password', ...Object.fromEntries(new FormData(e.currentTarget)) }); window.location.replace('/shahroz'); } catch (error) { setNotice(error instanceof Error ? error.message : 'Password change failed.'); } }}><label>New password<input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={256} required/></label><button disabled={busy}>Change password and sign out</button></form></section>
      <section className="owner-card"><h2>Active sessions</h2>{(data.sessions as Row[] || []).map(row => <div key={string(row.tokenHash)}><p>{row.current ? 'This session' : 'Owner session'} · Last active {date(row.lastSeenAt)}</p><button disabled={busy} onClick={() => void perform({ action: 'revokeSession', tokenHash: row.tokenHash })}>Revoke</button></div>)}<button onClick={() => void logout(true)}>Sign out everywhere</button></section><section className="owner-card"><h2>Audit log</h2>{(data.logs as Row[] || []).map((row, i) => <p key={i}>{string(row.action).replaceAll('_', ' ')} · {string(row.target)}<small>{date(row.createdAt)} · Request {string(row.requestId)}</small></p>)}</section></>}
      {editor && <dialog ref={dialog} className="owner-card owner-editor" aria-label="Record editor" onCancel={e => { e.preventDefault(); closeEditor(); }}>
        <div className="owner-record-heading"><h2>{isNew ? 'New' : 'Edit'} {view === 'founders' ? 'team member' : view === 'settings' ? 'site settings' : view === 'projects' ? 'project' : 'post'}</h2>
        <button type="button" aria-label="Close editor" disabled={busy} className="owner-secondary" onClick={closeEditor}>×</button></div>
        <form autoComplete="off" onSubmit={save}>
          <fieldset disabled={busy}>
          {Object.entries(editor).filter(([key]) => !(view === 'founders' && key === 'id')).map(([key, value]) => (
            <div key={key} className="owner-field-group" data-field={key}>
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
                    required={key === 'name' || key === 'position'}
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
                    <span style={{ fontSize: '12px', color: '#475569', fontWeight: 600 }}>Choose an image</span>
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
                      <span style={{ display: 'block', fontSize: '11px', color: '#64748b', marginBottom: '6px', fontWeight: 600 }}>Image preview</span>
                      <img
                        src={normalizeImagePath(string(value))}
                        alt="Image preview"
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
          </fieldset>
          <p>{view === 'posts' ? 'Article text renders safely as text blocks and fenced code. Use draft until ready. A future publish date delays public visibility.' : 'Image URLs must point to raster images. Leave the team image blank to use initials.'}</p>
          <div className="editor-actions">
            {notice && <div role="alert" className="owner-notice ai-pill editor-island">{notice}</div>}
            <button disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
            <button type="button" disabled={busy} className="owner-secondary" onClick={closeEditor}>Cancel</button>
            {dirty && <span>Unsaved changes</span>}
          </div>
        </form>
      </dialog>}
      <button className="owner-secondary" disabled={busy} onClick={() => void load()}>Refresh view</button>
    </>}
    </div></div>
  </div>;
}
