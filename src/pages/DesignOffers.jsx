import { useCallback, useEffect, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { AddSquareIcon, Edit02Icon, Delete02Icon, ViewIcon, ViewOffIcon, Cancel01Icon } from '@hugeicons/core-free-icons';
import { fetchDesignOffers, fetchDesignOffer, createDesignOffer, updateDesignOffer, deleteDesignOffer, fetchDesignCategories, fetchDesigns } from '../api';
import { SkeletonRows } from '../components/Skeleton';
import { SkeletonBlock } from '../components/Skeleton';

const money = (n) => `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const IST = 'Asia/Kolkata';
const fmtIST = (iso) => new Date(iso).toLocaleString('en-GB', { timeZone: IST, day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });
// An instant -> the IST date (YYYY-MM-DD) and time (HH:mm) shown in the form.
function istParts(iso) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: IST, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}
const toISTIso = (date, time) => `${date}T${time}:00+05:30`;
const STATUS = { active: ['active', 'Running'], upcoming: ['pending', 'Upcoming'], ended: ['removed', 'Ended'], off: ['suspended', 'Off'] };
const todayIST = () => istParts(new Date().toISOString()).date;

export default function DesignOffers() {
  const [offers, setOffers] = useState(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // null | 'new' | an offer
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');

  const load = useCallback(() => fetchDesignOffers().then((r) => { setOffers(r.data); setError(''); }).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  async function toggle(o) {
    setBusy(true);
    try { await updateDesignOffer(o.id, { is_active: !o.is_active }); setNotice(`${o.name} is now ${o.is_active ? 'off' : 'on'}.`); await load(); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  async function remove() {
    setBusy(true); setActionError('');
    try { await deleteDesignOffer(pending.id); setNotice(`${pending.name} was deleted. Prices are back to normal.`); setPending(null); await load(); }
    catch (e) { setActionError(e.message); } finally { setBusy(false); }
  }

  const count = (s) => (offers || []).filter((o) => o.status === s).length;

  return (
    <div className="clients">
      <div className="stats">
        <div className="kpi"><span className="stat-label">Offers</span><strong className="stat-value">{offers ? offers.length : '—'}</strong><span className="stat-hint">all time</span></div>
        <div className="kpi"><span className="stat-label">Running now</span><strong className="stat-value">{offers ? count('active') : '—'}</strong><span className="stat-hint">customers see the lower price</span></div>
        <div className="kpi"><span className="stat-label">Upcoming</span><strong className="stat-value">{offers ? count('upcoming') : '—'}</strong><span className="stat-hint">start on their date</span></div>
        <div className="kpi"><span className="stat-label">Ended</span><strong className="stat-value">{offers ? count('ended') : '—'}</strong><span className="stat-hint">finished</span></div>
      </div>

      <div className="toolbar">
        <span className="muted client-summary">All times are Indian Standard Time (IST). If two offers cover a design, the bigger discount is used.</span>
        <button className="btn primary with-icon" onClick={() => { setNotice(''); setEditing('new'); }}>
          <HugeiconsIcon icon={AddSquareIcon} size={18} strokeWidth={1.5} /> Add offer
        </button>
      </div>

      {error && <div className="notice">Could not load: {error}</div>}
      {notice && <div className="notice done"><span>{notice}</span><button className="btn small" onClick={() => setNotice('')}>Dismiss</button></div>}

      <div className="table-wrap">
        <table>
          <thead><tr><th>Offer</th><th className="num">Discount</th><th>Applies to</th><th>Starts (IST)</th><th>Ends (IST)</th><th>Status</th><th className="col-actions">Actions</th></tr></thead>
          <tbody>
            {(offers || []).map((o) => {
              const [cls, label] = STATUS[o.status] || STATUS.off;
              return (
                <tr key={o.id} className={o.status === 'off' || o.status === 'ended' ? 'is-removed' : ''}>
                  <td data-label="Offer"><span className="cell-strong">{o.name}</span></td>
                  <td data-label="Discount" className="num">{Number(o.percent)}% off</td>
                  <td data-label="Applies to">{o.scope === 'all' ? 'All designs' : `${o.design_count} selected ${o.design_count === 1 ? 'design' : 'designs'}`}</td>
                  <td data-label="Starts">{fmtIST(o.starts_at)}</td>
                  <td data-label="Ends">{fmtIST(o.ends_at)}</td>
                  <td data-label="Status"><span className={`status ${cls}`}>{label}</span></td>
                  <td data-label="Actions" className="col-actions">
                    <div className="row-actions">
                      <button className="act" title="Edit" aria-label={`Edit ${o.name}`} onClick={() => { setNotice(''); setEditing(o); }}><HugeiconsIcon icon={Edit02Icon} size={18} strokeWidth={1.5} /></button>
                      <button className="act" title={o.is_active ? 'Switch off' : 'Switch on'} aria-label={`${o.is_active ? 'Switch off' : 'Switch on'} ${o.name}`} disabled={busy} onClick={() => toggle(o)}><HugeiconsIcon icon={o.is_active ? ViewOffIcon : ViewIcon} size={18} strokeWidth={1.5} /></button>
                      <button className="act danger" title="Delete" aria-label={`Delete ${o.name}`} onClick={() => { setActionError(''); setPending(o); }}><HugeiconsIcon icon={Delete02Icon} size={18} strokeWidth={1.5} /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {!offers && !error && <SkeletonRows cols={7} />}
            {offers && offers.length === 0 && <tr className="empty"><td colSpan={7}>No offers yet. Add the first one with “Add offer”.</td></tr>}
          </tbody>
        </table>
      </div>

      {editing && <OfferModal offer={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={(msg) => { setEditing(null); setNotice(msg); load(); }} />}

      {pending && (
        <div className="modal-backdrop" onClick={() => !busy && setPending(null)}>
          <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h2>Delete offer</h2>
            <p className="modal-user">{pending.name} · {Number(pending.percent)}% off</p>
            <p>The offer is removed and designs go back to their normal price straight away. This can’t be undone.</p>
            {actionError && <p className="modal-error">{actionError}</p>}
            <div className="modal-btns">
              <button className="btn" onClick={() => setPending(null)} disabled={busy}>Cancel</button>
              <button className="btn primary danger" onClick={remove} disabled={busy}>{busy ? 'Working…' : 'Delete'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function OfferModal({ offer, onClose, onSaved }) {
  const [v, setV] = useState({ name: offer ? offer.name : '', percent: offer ? String(Number(offer.percent)) : '', scope: offer ? offer.scope : 'all', is_active: offer ? offer.is_active : true });
  const [start, setStart] = useState(offer ? istParts(offer.starts_at) : { date: todayIST(), time: '00:00' });
  const [end, setEnd] = useState(offer ? istParts(offer.ends_at) : { date: todayIST(), time: '23:59' });
  const [items, setItems] = useState([]); // chosen designs
  const [loadingItems, setLoadingItems] = useState(!!offer && offer.scope === 'selected');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState({});

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !saving && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  useEffect(() => {
    if (!offer || offer.scope !== 'selected') return;
    fetchDesignOffer(offer.id).then((r) => setItems(r.items || [])).catch((e) => setError(e.message)).finally(() => setLoadingItems(false));
  }, [offer]);

  const key = (d) => `${d.category}:${d.id}`;
  const add = (d) => setItems((xs) => (xs.some((x) => key(x) === key(d)) ? xs : [...xs, d]));
  const dropItem = (d) => setItems((xs) => xs.filter((x) => key(x) !== key(d)));
  const set = (k) => (e) => { setV((x) => ({ ...x, [k]: e.target.value })); setFields((f) => ({ ...f, [k]: undefined })); };

  const pct = Number(v.percent);
  async function submit(e) {
    e.preventDefault();
    setError(''); setFields({});
    if (!start.date || !start.time || !end.date || !end.time) return setError('Choose the start and end date and time.');
    const starts_at = toISTIso(start.date, start.time);
    const ends_at = toISTIso(end.date, end.time);
    if (new Date(ends_at) <= new Date(starts_at)) return setError('The end must be after the start.');
    if (v.scope === 'selected' && items.length === 0) return setError('Pick at least one design, or choose “All designs”.');
    const body = { name: v.name.trim(), percent: pct, starts_at, ends_at, scope: v.scope, is_active: v.is_active };
    if (v.scope === 'selected') body.items = items.map((d) => ({ category: d.category, id: d.id }));
    setSaving(true);
    try {
      if (offer) await updateDesignOffer(offer.id, body); else await createDesignOffer(body);
      onSaved(offer ? `${v.name} was saved.` : `${v.name} was added.`);
    } catch (err) {
      setFields(err.fields || {});
      setError(err.fields && Object.keys(err.fields).length ? '' : err.message);
    } finally { setSaving(false); }
  }
  const fe = (k, label) => fields[k] && <small className="field-error">{label} {fields[k]}</small>;

  return (
    <div className="modal-backdrop" onClick={() => !saving && onClose()}>
      <form className="modal wide" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} onSubmit={submit} noValidate>
        <h2>{offer ? 'Edit offer' : 'Add offer'}</h2>
        <p className="muted" style={{ marginBottom: 0 }}>While the offer runs, customers see the lower price on the website and app, and pay it at checkout.</p>
        <div className="form-grid">
          <label className="field full"><span>Offer name</span><input value={v.name} onChange={set('name')} maxLength={120} placeholder="e.g. Pongal sale" autoFocus />{fe('name', 'Name')}</label>
          <label className="field"><span>Discount (% off)</span><input type="number" min="1" max="99" step="0.5" inputMode="decimal" value={v.percent} onChange={set('percent')} placeholder="e.g. 20" />{fe('percent', 'Discount')}</label>
          <label className="field"><span>Offer is</span>
            <select value={v.is_active ? 'on' : 'off'} onChange={(e) => setV((x) => ({ ...x, is_active: e.target.value === 'on' }))}><option value="on">On</option><option value="off">Off (paused)</option></select>
          </label>
          <label className="field"><span>Start date</span><input type="date" value={start.date} onChange={(e) => setStart((s) => ({ ...s, date: e.target.value }))} />{fe('starts_at', 'Start')}</label>
          <label className="field"><span>Start time (IST)</span><input type="time" value={start.time} onChange={(e) => setStart((s) => ({ ...s, time: e.target.value }))} /></label>
          <label className="field"><span>End date</span><input type="date" value={end.date} min={start.date} onChange={(e) => setEnd((s) => ({ ...s, date: e.target.value }))} />{fe('ends_at', 'End')}</label>
          <label className="field"><span>End time (IST)</span><input type="time" value={end.time} onChange={(e) => setEnd((s) => ({ ...s, time: e.target.value }))} /></label>
          <label className="field full"><span>Applies to</span>
            <select value={v.scope} onChange={set('scope')}><option value="all">All designs</option><option value="selected">Only the designs I pick</option></select>
          </label>
        </div>

        {v.scope === 'selected' && (
          <DesignPicker items={items} loading={loadingItems} pct={pct} onAdd={add} onRemove={dropItem} itemKey={key} />
        )}
        {fe('items', 'Designs')}
        {error && <p className="modal-error">{error}</p>}
        <div className="modal-btns">
          <button type="button" className="btn" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className="btn primary" disabled={saving}>{saving ? 'Saving…' : offer ? 'Save changes' : 'Add offer'}</button>
        </div>
      </form>
    </div>
  );
}

function DesignPicker({ items, loading, pct, onAdd, onRemove, itemKey }) {
  const [cats, setCats] = useState([]);
  const [category, setCategory] = useState('all');
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const seq = useRef(0);

  useEffect(() => { fetchDesignCategories().then((c) => setCats(c.filter((x) => x.key !== 'free_image'))).catch(() => {}); }, []);
  useEffect(() => {
    const n = ++seq.current;
    const t = setTimeout(() => {
      setSearching(true);
      fetchDesigns({ category, label: 'all', search: q.trim(), offset: 0, limit: 30 })
        .then((r) => { if (n === seq.current) setResults(r.data.filter((d) => d.category !== 'free_image')); })
        .catch(() => { if (n === seq.current) setResults([]); })
        .finally(() => { if (n === seq.current) setSearching(false); });
    }, 250);
    return () => clearTimeout(t);
  }, [category, q]);

  const chosen = new Set(items.map(itemKey));
  const label = (c) => (cats.find((x) => x.key === c) || {}).label || c;
  const off = (d) => (Number.isFinite(pct) && pct > 0 && pct < 100 ? Math.max(1, Math.round((Number(d.final_price) * (100 - pct)) / 100)) : null);

  return (
    <div className="picker">
      <h3 className="sub-title" style={{ marginTop: 16 }}>Designs in this offer ({items.length})</h3>
      {loading && <SkeletonBlock lines={2} />}
      <div className="chips" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '6px 0 12px' }}>
        {items.map((d) => (
          <span key={itemKey(d)} className="support-tag" style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 8px' }}>
            {d.name || d.product_id || `#${d.id}`} · {label(d.category)}
            <button type="button" className="act" style={{ padding: 0 }} aria-label={`Remove ${d.name || d.product_id}`} onClick={() => onRemove(d)}><HugeiconsIcon icon={Cancel01Icon} size={12} strokeWidth={2} /></button>
          </span>
        ))}
        {!loading && items.length === 0 && <span className="muted">Nothing picked yet. Search below and tap a design to add it.</span>}
      </div>
      <div className="form-grid">
        <label className="field"><span>Category</span>
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="all">All categories</option>
            {cats.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
          </select>
        </label>
        <label className="field"><span>Search name or code</span><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type to search" /></label>
      </div>
      <div className="table-wrap" style={{ maxHeight: 260, overflow: 'auto', marginTop: 8 }}>
        <table>
          <tbody>
            {results.map((d) => {
              const on = chosen.has(itemKey(d));
              const np = off(d);
              return (
                <tr key={itemKey(d)}>
                  <td style={{ width: 48 }}>{d.image_url ? <img src={d.image_url} alt="" width={36} height={36} style={{ objectFit: 'cover' }} /> : null}</td>
                  <td><span className="cell-strong">{d.name || d.product_id}</span><br /><span className="muted">{label(d.category)} · {d.product_id}</span></td>
                  <td className="num">{money(d.final_price)}{np ? <> → <strong>{money(np)}</strong></> : null}</td>
                  <td className="col-actions"><button type="button" className="btn small" onClick={() => (on ? onRemove(d) : onAdd(d))}>{on ? 'Remove' : 'Add'}</button></td>
                </tr>
              );
            })}
            {searching && <tr className="empty"><td colSpan={4}>Searching…</td></tr>}
            {!searching && results.length === 0 && <tr className="empty"><td colSpan={4}>No designs found.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
