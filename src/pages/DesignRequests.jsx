import { Fragment, useEffect, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Search01Icon, ArrowRight01Icon, ArrowDown01Icon, Call02Icon, Mail01Icon, Delete02Icon, Attachment01Icon, Cancel01Icon } from '@hugeicons/core-free-icons';
import { fetchDesignRequests, fetchDesignRequestSummary, updateDesignRequest, deleteDesignRequest, designRequestImageUrl, designRequestFileUrl } from '../api';
import useInfiniteList from '../useInfiniteList';
import ScrollFooter from '../components/ScrollFooter';
import { SkeletonRows } from '../components/Skeleton';

const LIMIT = 30;
const MAX_NOTE = 2000;
const MAX_FILES = 5;
const MAX_FILE_MB = 20;
const FILE_TYPES = '.jpg,.jpeg,.png,.webp,.gif,.svg,.pdf,.zip,.psd,.ai,.eps,.cdr,.tif,.tiff,.mp4,.mov';
const size = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
// the steps of a work, in order; the customer sees how far it has got
const STEPS = [['new', 'Received'], ['contacted', 'Contacted'], ['in_progress', 'In progress'], ['review', 'Ready for review'], ['done', 'Delivered']];
const LABEL = Object.fromEntries(STEPS);
const FILTERS = [['new', 'New'], ['contacted', 'Contacted'], ['in_progress', 'In progress'], ['review', 'Review'], ['done', 'Done'], ['all', 'All']];
const money = (n) => `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const fmtDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
const fmtDay = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
const fmtTime = (d) => new Date(d).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const today = () => new Date().toISOString().slice(0, 10);
const overdue = (r) => r.status !== 'done' && r.due_date && r.due_date < today();

function ago(d) {
  const days = Math.floor((Date.now() - new Date(d).getTime()) / 86400000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
}

export default function DesignRequests() {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('new'); // what needs a reply first
  const [summary, setSummary] = useState(null);
  const [open, setOpen] = useState({});
  const [edits, setEdits] = useState({}); // request id -> what is being changed
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState({});
  const [done, setDone] = useState('');

  const loadSummary = () => fetchDesignRequestSummary().then(setSummary).catch(() => {});
  useEffect(() => { loadSummary(); }, []);
  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const list = useInfiniteList(
    ({ offset, limit, signal }) => fetchDesignRequests({ search: query, status, offset, limit, signal }),
    [query, status],
    LIMIT,
    (r) => r.id
  );
  const { items, loading, error: loadError } = list;

  const toggle = (r) => setOpen((o) => { if (o[r.id]) { const { [r.id]: _x, ...rest } = o; return rest; } return { ...o, [r.id]: true }; });
  const val = (r, k) => {
    const e = edits[r.id] || {};
    if (e[k] !== undefined) return e[k];
    if (k === 'status') return r.status;
    if (k === 'message') return '';
    if (k === 'normal_cost') return r.normal_cost == null ? '' : String(r.normal_cost);
    if (k === 'admin_note') return r.admin_note || '';
    return r[k] || '';
  };
  const edit = (r, k, v) => setEdits((x) => ({ ...x, [r.id]: { ...x[r.id], [k]: v } }));
  const changes = (r) => {
    const c = {};
    if (val(r, 'status') !== r.status) c.status = val(r, 'status');
    if (val(r, 'message').trim()) c.message = val(r, 'message').trim();
    if (val(r, 'due_date') && val(r, 'due_date') !== r.due_date) c.due_date = val(r, 'due_date');
    if (val(r, 'normal_cost') !== (r.normal_cost == null ? '' : String(r.normal_cost))) c.normal_cost = val(r, 'normal_cost') === '' ? null : val(r, 'normal_cost');
    if (val(r, 'admin_note') !== (r.admin_note || '')) c.admin_note = val(r, 'admin_note');
    if ((edits[r.id]?.files || []).length) c.files = edits[r.id].files;
    return c;
  };
  const addFiles = (r, picked) => {
    const have = edits[r.id]?.files || [];
    const next = [...have];
    let problem = '';
    for (const f of picked) {
      if (next.length >= MAX_FILES) { problem = `You can send at most ${MAX_FILES} files at a time.`; break; }
      if (f.size > MAX_FILE_MB * 1024 * 1024) { problem = `${f.name} is over ${MAX_FILE_MB} MB.`; continue; }
      next.push(f);
    }
    setError((e) => ({ ...e, [r.id]: problem || undefined }));
    edit(r, 'files', next);
  };
  const dropFile = (r, i) => edit(r, 'files', (edits[r.id]?.files || []).filter((_, j) => j !== i));
  const quote = (r) => {
    const n = Number(val(r, 'normal_cost'));
    return val(r, 'normal_cost') !== '' && Number.isFinite(n) ? Math.round(n * (r.cost_percent || 100)) / 100 : null;
  };

  async function save(r) {
    const c = changes(r);
    if (!Object.keys(c).length) return;
    setBusy(r.id);
    setError((e) => ({ ...e, [r.id]: undefined }));
    try {
      const saved = await updateDesignRequest(r.id, c);
      setDone(c.status || c.message || c.files ? `${r.name} was told: ${LABEL[saved.status]}${c.message ? ' with your message' : ''}${c.files ? ` and ${c.files.length} ${c.files.length === 1 ? 'file' : 'files'}` : ''}.` : `Saved the changes for ${r.name}.`);
      setEdits((x) => { const { [r.id]: _y, ...rest } = x; return rest; });
      // a request that no longer matches the open filter leaves the list; otherwise it just changes
      if (status !== 'all' && saved.status !== status) list.removeWhere((x) => x.id === r.id);
      else list.updateWhere((x) => x.id === r.id, saved);
      loadSummary();
    } catch (e) {
      setError((m) => ({ ...m, [r.id]: e.message }));
    } finally {
      setBusy(null);
    }
  }

  async function remove(r) {
    if (!window.confirm(`Delete the request from ${r.name}? Its pictures are deleted too.`)) return;
    setBusy(r.id);
    try {
      await deleteDesignRequest(r.id);
      setDone(`Deleted the request from ${r.name}.`);
      list.removeWhere((x) => x.id === r.id);
      loadSummary();
    } catch (e) {
      setError((m) => ({ ...m, [r.id]: e.message }));
    } finally {
      setBusy(null);
    }
  }

  const working = summary ? summary.contacted + summary.in_progress + summary.review : null;

  return (
    <div className="doubts">
      <div className="stats">
        <div className="kpi"><span className="stat-label">New works</span><strong className="stat-value">{summary ? summary.new : '—'}</strong><span className="stat-hint">{summary ? (summary.new ? `oldest sent ${ago(summary.oldestNew)}` : 'you’re all caught up') : ''}</span></div>
        <div className="kpi"><span className="stat-label">In progress</span><strong className="stat-value">{working ?? '—'}</strong><span className="stat-hint">contacted, working or in review</span></div>
        <div className="kpi"><span className="stat-label">Overdue</span><strong className="stat-value">{summary ? summary.overdue : '—'}</strong><span className="stat-hint">{summary && summary.overdue ? 'past their due date' : 'none late'}</span></div>
        <div className="kpi"><span className="stat-label">Delivered</span><strong className="stat-value">{summary ? summary.done : '—'}</strong><span className="stat-hint">{summary ? `${summary.total} works in all` : ''}</span></div>
      </div>

      <div className="toolbar">
        <div className="search wide">
          <HugeiconsIcon icon={Search01Icon} size={18} strokeWidth={1.5} />
          <input placeholder="Search a name, phone, email or requirement" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="segmented">
          {FILTERS.map(([v, label]) => (
            <button key={v} className={status === v ? 'on' : ''} onClick={() => setStatus(v)}>
              {label}{summary && v !== 'all' ? <span className="seg-count">{summary[v]}</span> : null}
            </button>
          ))}
        </div>
      </div>

      {done && <div className="notice done"><span>{done}</span><button className="btn small" onClick={() => setDone('')}>Dismiss</button></div>}
      {loadError && <div className="notice">Could not load requests: {loadError}</div>}

      <div className={`table-wrap${loading && items.length ? ' loading' : ''}`}>
        <table className="orders-table doubts-table">
          <thead>
            <tr><th className="col-toggle" /><th>Customer</th><th>Work</th><th>Package</th><th>Due</th><th>Status</th></tr>
          </thead>
          <tbody>
            {items.map((r) => {
              const isOpen = Boolean(open[r.id]);
              const late = overdue(r);
              return (
                <Fragment key={r.id}>
                  <tr className={`clickable-row${isOpen ? ' is-open' : ''}`} tabIndex={0} aria-expanded={isOpen} onClick={() => toggle(r)}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget && (e.preventDefault(), toggle(r))}>
                    <td className="col-toggle" data-label=""><HugeiconsIcon icon={isOpen ? ArrowDown01Icon : ArrowRight01Icon} size={16} strokeWidth={1.5} /></td>
                    <td data-label="Customer">
                      <div className="customer-cell">
                        <span className="cell-strong">{r.name}</span>
                        <span className="muted">{r.phone} · {fmtDate(r.created_at)}</span>
                      </div>
                    </td>
                    <td data-label="Work" className="wrap"><span className="question-preview">{r.requirement}</span></td>
                    <td data-label="Package">{r.package_name ? <div className="customer-cell"><span>{r.package_name}</span><span className="muted">{r.cost_percent}% cost · {r.delivery_days}d</span></div> : <span className="muted">No package</span>}</td>
                    <td data-label="Due">{r.due_date ? <span className={late ? 'field-error' : ''}>{fmtDay(r.due_date)}{late ? ' · late' : ''}</span> : <span className="muted">—</span>}</td>
                    <td data-label="Status"><span className={`status ${r.status === 'new' ? 'suspended' : 'active'}`}>{LABEL[r.status]}</span></td>
                  </tr>

                  {isOpen && (
                    <tr className="order-items-row">
                      <td colSpan={6}>
                        <div className="doubt-detail">
                          <h4 className="sub-title">What they need</h4>
                          <div className="question-box">{r.requirement}</div>
                          {r.notes && (<><h4 className="sub-title">Their notes</h4><div className="question-box">{r.notes}</div></>)}

                          <h4 className="sub-title">Contact</h4>
                          <div className="request-contact">
                            <strong>{r.name}</strong>
                            <a href={`tel:${r.phone.replace(/[^\d+]/g, '')}`}><HugeiconsIcon icon={Call02Icon} size={16} strokeWidth={1.6} /> {r.phone}</a>
                            <a href={`mailto:${r.email}`}><HugeiconsIcon icon={Mail01Icon} size={16} strokeWidth={1.6} /> {r.email}</a>
                            <span className="muted">Sent {fmtDate(r.created_at)} {fmtTime(r.created_at)} from {r.source === 'app' ? 'the mobile app' : 'the website'}</span>
                          </div>

                          {r.image_count > 0 && (
                            <>
                              <h4 className="sub-title">Pictures they attached</h4>
                              <div className="request-images">
                                {Array.from({ length: r.image_count }, (_, i) => (
                                  <a key={i} href={designRequestImageUrl(r.id, i + 1)} target="_blank" rel="noreferrer" title="Open full size">
                                    <img src={designRequestImageUrl(r.id, i + 1)} alt={`Picture ${i + 1} from ${r.name}`} loading="lazy" />
                                  </a>
                                ))}
                              </div>
                            </>
                          )}

                          <h4 className="sub-title">Progress the customer sees</h4>
                          <div className="step-pick" role="radiogroup" aria-label="Step">
                            {STEPS.map(([k, label], i) => (
                              <button key={k} type="button" role="radio" aria-checked={val(r, 'status') === k} className={`step-chip${val(r, 'status') === k ? ' on' : ''}${STEPS.findIndex(([s]) => s === val(r, 'status')) > i ? ' past' : ''}`}
                                onClick={() => edit(r, 'status', k)}>{i + 1}. {label}</button>
                            ))}
                          </div>
                          <textarea className="answer-box" rows={2} maxLength={1000} placeholder="A message for the customer (optional), for example “Started on the peacock pallu, first draft tomorrow”"
                            aria-label={`Message for ${r.name}`} value={val(r, 'message')} onChange={(e) => edit(r, 'message', e.target.value)} />
                          <div className="work-files">
                            <label className="btn small work-attach">
                              <HugeiconsIcon icon={Attachment01Icon} size={16} strokeWidth={1.6} /> Attach finished work
                              <input type="file" multiple accept={FILE_TYPES} hidden onChange={(e) => { addFiles(r, [...e.target.files]); e.target.value = ''; }} />
                            </label>
                            <span className="muted">Up to {MAX_FILES} files, {MAX_FILE_MB} MB each: images, PDF, ZIP, PSD, AI, EPS, CDR</span>
                          </div>
                          {(edits[r.id]?.files || []).length > 0 && (
                            <ul className="file-list">
                              {edits[r.id].files.map((f, i) => (
                                <li key={`${f.name}-${i}`}><span>{f.name}</span><span className="muted">{size(f.size)}</span>
                                  <button type="button" className="icon-btn" aria-label={`Remove ${f.name}`} onClick={() => dropFile(r, i)}><HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={1.8} /></button></li>
                              ))}
                            </ul>
                          )}
                          {r.files && r.files.length > 0 && (
                            <>
                              <h4 className="sub-title">Files already sent</h4>
                              <ul className="file-list">
                                {r.files.map((f) => (
                                  <li key={f.id}><a href={designRequestFileUrl(r.id, f.id)} target="_blank" rel="noreferrer">{f.name}</a><span className="muted">{size(f.size)} · {fmtDate(f.created_at)}</span></li>
                                ))}
                              </ul>
                            </>
                          )}
                          <p className="muted request-hint">The customer is emailed when you change the step, send a message or attach files.</p>

                          <h4 className="sub-title">Price and due date{r.package_name ? ` · ${r.package_name}: the work costs ${r.cost_percent}% of the normal cost, ${r.delivery_days} days` : ''}</h4>
                          <div className="request-money">
                            <label className="field"><span>Normal cost of this work (₹)</span><input type="number" min="0" step="1" inputMode="decimal" value={val(r, 'normal_cost')} onChange={(e) => edit(r, 'normal_cost', e.target.value)} placeholder="e.g. 2000" /></label>
                            <div className="request-quote"><span className="muted">Customer pays</span><strong>{quote(r) == null ? '—' : money(quote(r))}</strong></div>
                            <label className="field"><span>Due date</span><input type="date" value={val(r, 'due_date')} onChange={(e) => edit(r, 'due_date', e.target.value)} /></label>
                          </div>

                          <h4 className="sub-title">Your private note</h4>
                          <textarea className="answer-box" rows={2} maxLength={MAX_NOTE} placeholder="Notes for yourself: what was agreed…"
                            aria-label={`Note about ${r.name}`} value={val(r, 'admin_note')} onChange={(e) => edit(r, 'admin_note', e.target.value)} />
                          <div className="answer-foot">
                            <span className={error[r.id] ? 'field-error' : 'counter'}>{error[r.id] || `${val(r, 'admin_note').length}/${MAX_NOTE}`}</span>
                            <div className="answer-actions">
                              <button type="button" className="btn" onClick={() => remove(r)} disabled={busy === r.id} title="Delete this request">
                                <HugeiconsIcon icon={Delete02Icon} size={16} strokeWidth={1.6} /> Delete
                              </button>
                              <button type="button" className="btn primary" onClick={() => save(r)} disabled={busy === r.id || !Object.keys(changes(r)).length}>
                                {busy === r.id ? 'Saving…' : changes(r).status || changes(r).message || changes(r).files ? 'Save and tell the customer' : 'Save changes'}
                              </button>
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
            {loading && items.length === 0 && <SkeletonRows cols={6} />}
            {!loading && !loadError && items.length === 0 && (
              <tr className="empty"><td colSpan={6}>
                {query ? 'No requests match.' : status === 'new' ? 'No new works. You’re all caught up.' : 'No requests here yet.'}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      <ScrollFooter list={list} noun="requests" />
    </div>
  );
}
