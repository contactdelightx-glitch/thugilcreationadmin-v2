import { useCallback, useEffect, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { AddSquareIcon, Edit02Icon, Delete02Icon, ViewIcon, ViewOffIcon } from '@hugeicons/core-free-icons';
import { fetchDesignPackages, createDesignPackage, updateDesignPackage, deleteDesignPackage, fetchDesignSubscriptions } from '../api';
import { SkeletonRows } from '../components/Skeleton';

const money = (n) => `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const fmtDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
const days = (n) => `${n} ${n === 1 ? 'day' : 'days'}`;
const EMPTY = { name: '', description: '', details: '', price: '', cost_percent: '100', delivery_days: '3', validity_days: '30', max_requests: '', is_active: true, is_popular: false };

// The packages a customer picks before sending work to the designer. The admin decides what each costs, how much of the
// normal work cost it charges, and how many days a work takes.
export default function DesignPackages() {
  const [packages, setPackages] = useState(null);
  const [subs, setSubs] = useState([]);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // null | 'new' | a package
  const [pending, setPending] = useState(null); // the package about to be deleted
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');

  const load = useCallback(() => Promise.all([fetchDesignPackages(), fetchDesignSubscriptions()])
    .then(([p, s]) => { setPackages(p.data); setSubs(s.data); setError(''); })
    .catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  async function toggle(p) {
    setBusy(true);
    try { await updateDesignPackage(p.id, { is_active: !p.is_active }); setNotice(`${p.name} is now ${p.is_active ? 'off: customers can’t pick it' : 'on: customers can pick it'}.`); await load(); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  async function remove() {
    setBusy(true); setActionError('');
    try { await deleteDesignPackage(pending.id); setNotice(`${pending.name} was deleted.`); setPending(null); await load(); }
    catch (e) { setActionError(e.message); } finally { setBusy(false); }
  }

  const active = (packages || []).filter((p) => p.is_active).length;
  const activeSubs = (packages || []).reduce((n, p) => n + p.active_subscribers, 0);

  return (
    <div className="clients">
      <div className="stats">
        <div className="kpi"><span className="stat-label">Packages</span><strong className="stat-value">{packages ? packages.length : '—'}</strong><span className="stat-hint">{packages ? `${active} on for customers` : ''}</span></div>
        <div className="kpi"><span className="stat-label">Active customers</span><strong className="stat-value">{packages ? activeSubs : '—'}</strong><span className="stat-hint">with a package running</span></div>
        <div className="kpi"><span className="stat-label">Packages sold</span><strong className="stat-value">{packages ? packages.reduce((n, p) => n + p.subscribers, 0) : '—'}</strong><span className="stat-hint">all time</span></div>
        <div className="kpi"><span className="stat-label">Package income</span><strong className="stat-value">{money(subs.reduce((n, s) => n + s.price_paid, 0))}</strong><span className="stat-hint">from the latest {subs.length}</span></div>
      </div>

      <div className="toolbar">
        <span className="muted client-summary">Customers pick a package, then send their work to the designer.</span>
        <button className="btn primary with-icon" onClick={() => { setNotice(''); setEditing('new'); }}>
          <HugeiconsIcon icon={AddSquareIcon} size={18} strokeWidth={1.5} /> Add package
        </button>
      </div>

      {error && <div className="notice">Could not load: {error}</div>}
      {notice && <div className="notice done"><span>{notice}</span><button className="btn small" onClick={() => setNotice('')}>Dismiss</button></div>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Package</th><th className="num">Price</th><th className="num">Work cost</th><th className="num">Delivery</th><th className="num">Valid for</th><th className="num">Works</th><th className="num">Customers</th><th>Status</th><th className="col-actions">Actions</th></tr>
          </thead>
          <tbody>
            {(packages || []).map((p) => (
              <tr key={p.id} className={!p.is_active ? 'is-removed' : ''}>
                <td data-label="Package"><div className="customer-cell"><span className="cell-strong">{p.name}{p.is_popular ? <span className="support-tag">Most popular</span> : null}</span><span className="muted">{p.description || ''}</span></div></td>
                <td data-label="Price" className="num">{p.price === 0 ? 'Free' : money(p.price)}</td>
                <td data-label="Work cost" className="num">{p.cost_percent}% of normal</td>
                <td data-label="Delivery" className="num">{days(p.delivery_days)}</td>
                <td data-label="Valid for" className="num">{days(p.validity_days)}</td>
                <td data-label="Works" className="num">{p.max_requests || 'Unlimited'}</td>
                <td data-label="Customers" className="num">{p.active_subscribers} <span className="muted">/ {p.subscribers}</span></td>
                <td data-label="Status"><span className={`status ${p.is_active ? 'active' : 'suspended'}`}>{p.is_active ? 'On' : 'Off'}</span></td>
                <td data-label="Actions" className="col-actions">
                  <div className="row-actions">
                    <button className="act" title="Edit" aria-label={`Edit ${p.name}`} onClick={() => { setNotice(''); setEditing(p); }}><HugeiconsIcon icon={Edit02Icon} size={18} strokeWidth={1.5} /></button>
                    <button className="act" title={p.is_active ? 'Switch off' : 'Switch on'} aria-label={`${p.is_active ? 'Switch off' : 'Switch on'} ${p.name}`} disabled={busy} onClick={() => toggle(p)}><HugeiconsIcon icon={p.is_active ? ViewOffIcon : ViewIcon} size={18} strokeWidth={1.5} /></button>
                    <button className="act danger" title="Delete" aria-label={`Delete ${p.name}`} onClick={() => { setActionError(''); setPending(p); }}><HugeiconsIcon icon={Delete02Icon} size={18} strokeWidth={1.5} /></button>
                  </div>
                </td>
              </tr>
            ))}
            {!packages && !error && <SkeletonRows cols={9} />}
            {packages && packages.length === 0 && <tr className="empty"><td colSpan={9}>No packages yet. Add the first one with “Add package”.</td></tr>}
          </tbody>
        </table>
      </div>

      <h3 className="sub-title" style={{ marginTop: 24 }}>Who bought a package</h3>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Customer</th><th>Package</th><th className="num">Paid</th><th>Bought</th><th>Valid until</th><th className="num">Works sent</th><th>Status</th></tr></thead>
          <tbody>
            {subs.map((s) => (
              <tr key={s.id}>
                <td data-label="Customer"><div className="customer-cell"><span className="cell-strong">{s.full_name || s.email}</span><span className="muted">{s.full_name ? s.email : ''}{s.phone ? ` · ${s.phone}` : ''}</span></div></td>
                <td data-label="Package">{s.package_name} <span className="muted">· {s.cost_percent}% · {days(s.delivery_days)}</span></td>
                <td data-label="Paid" className="num">{s.price_paid === 0 ? 'Free' : money(s.price_paid)}</td>
                <td data-label="Bought">{fmtDate(s.starts_at)}</td>
                <td data-label="Valid until">{fmtDate(s.expires_at)}</td>
                <td data-label="Works sent" className="num">{s.used}{s.max_requests ? ` / ${s.max_requests}` : ''}</td>
                <td data-label="Status"><span className={`status ${s.active ? 'active' : 'suspended'}`}>{s.active ? 'Running' : 'Ended'}</span></td>
              </tr>
            ))}
            {packages && subs.length === 0 && <tr className="empty"><td colSpan={7}>Nobody has bought a package yet.</td></tr>}
          </tbody>
        </table>
      </div>

      {editing && <PackageModal pkg={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={(msg) => { setEditing(null); setNotice(msg); load(); }} />}

      {pending && (
        <div className="modal-backdrop" onClick={() => !busy && setPending(null)}>
          <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h2>Delete package</h2>
            <p className="modal-user">{pending.name}</p>
            <p>{pending.subscribers ? 'Customers have bought this package, so it can’t be deleted. Switch it off instead and it disappears for new customers.' : 'This package will be deleted and can’t be restored.'}</p>
            {actionError && <p className="modal-error">{actionError}</p>}
            <div className="modal-btns">
              <button className="btn" onClick={() => setPending(null)} disabled={busy}>Cancel</button>
              {!pending.subscribers && <button className="btn primary danger" onClick={remove} disabled={busy}>{busy ? 'Working…' : 'Delete'}</button>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PackageModal({ pkg, onClose, onSaved }) {
  const [v, setV] = useState(pkg ? {
    name: pkg.name, description: pkg.description || '', details: pkg.details || '', price: String(pkg.price), cost_percent: String(pkg.cost_percent),
    delivery_days: String(pkg.delivery_days), validity_days: String(pkg.validity_days), max_requests: pkg.max_requests ? String(pkg.max_requests) : '', is_active: pkg.is_active, is_popular: pkg.is_popular,
  } : EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState({});
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !saving && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  const set = (k) => (e) => { setV((x) => ({ ...x, [k]: e.target.value })); setFields((f) => ({ ...f, [k]: undefined })); };

  async function submit(e) {
    e.preventDefault();
    setSaving(true); setError(''); setFields({});
    const body = { ...v, max_requests: v.max_requests.trim() === '' ? null : v.max_requests };
    try {
      if (pkg) await updateDesignPackage(pkg.id, body); else await createDesignPackage(body);
      onSaved(pkg ? `${v.name} was saved.` : `${v.name} was added.`);
    } catch (err) {
      setFields(err.fields || {});
      setError(err.fields && Object.keys(err.fields).length ? '' : err.message);
    } finally { setSaving(false); }
  }
  const fe = (k, label) => fields[k] && <small className="field-error">{label} {fields[k]}</small>;
  const pct = Number(v.cost_percent);

  return (
    <div className="modal-backdrop" onClick={() => !saving && onClose()}>
      <form className="modal wide" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} onSubmit={submit} noValidate>
        <h2>{pkg ? 'Edit package' : 'Add package'}</h2>
        <p className="muted" style={{ marginBottom: 0 }}>{pkg ? 'Customers who already bought it keep the terms they paid for.' : 'A customer pays the price once, then can send work for the number of days it is valid.'}</p>
        <div className="form-grid">
          <label className="field full"><span>Package name</span><input value={v.name} onChange={set('name')} maxLength={80} placeholder="e.g. Gold" autoFocus />{fe('name', 'Name')}</label>
          <label className="field full"><span>Short line under the name <em>(optional)</em></span><input value={v.description} onChange={set('description')} maxLength={200} placeholder="e.g. Our fastest service" />{fe('description', 'It')}</label>
          <label className="field"><span>Price to join (₹)</span><input type="number" min="0" step="1" inputMode="decimal" value={v.price} onChange={set('price')} placeholder="e.g. 999" />{fe('price', 'Price')}</label>
          <label className="field"><span>Work cost (% of the normal cost)</span><input type="number" min="1" max="100" step="1" inputMode="numeric" value={v.cost_percent} onChange={set('cost_percent')} placeholder="e.g. 75" />{fe('cost_percent', 'Work cost')}</label>
          <label className="field"><span>Days to finish one work</span><input type="number" min="1" max="365" step="1" inputMode="numeric" value={v.delivery_days} onChange={set('delivery_days')} placeholder="e.g. 3" />{fe('delivery_days', 'Days')}</label>
          <label className="field"><span>Package valid for (days)</span><input type="number" min="1" max="3650" step="1" inputMode="numeric" value={v.validity_days} onChange={set('validity_days')} placeholder="e.g. 30" />{fe('validity_days', 'Valid days')}</label>
          <label className="field"><span>How many works <em>(empty = unlimited)</em></span><input type="number" min="1" step="1" inputMode="numeric" value={v.max_requests} onChange={set('max_requests')} placeholder="Unlimited" />{fe('max_requests', 'Works')}</label>
          <label className="field"><span>Shown to customers</span>
            <select value={v.is_active ? 'on' : 'off'} onChange={(e) => setV((x) => ({ ...x, is_active: e.target.value === 'on' }))}><option value="on">On</option><option value="off">Off</option></select>
          </label>
          <label className="field"><span>“Most popular” tag on the card</span>
            <select value={v.is_popular ? 'yes' : 'no'} onChange={(e) => setV((x) => ({ ...x, is_popular: e.target.value === 'yes' }))}><option value="no">No tag</option><option value="yes">Show “Most popular”</option></select>
          </label>
          <label className="field full"><span>What is included <em>(one point per line)</em></span><textarea rows={4} value={v.details} onChange={set('details')} maxLength={2000} placeholder={'Pallu, butta or border designs\nTwo free changes\nFiles in BMP and PNG'} />{fe('details', 'Details')}</label>
        </div>
        {Number.isFinite(pct) && pct > 0 && pct <= 100 && <p className="muted">A work with a normal cost of ₹1,000 costs the customer <strong>{money((1000 * pct) / 100)}</strong>{pct < 100 ? ` (${100 - pct}% less)` : ''}.</p>}
        {error && <p className="modal-error">{error}</p>}
        <div className="modal-btns">
          <button type="button" className="btn" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className="btn primary" disabled={saving}>{saving ? 'Saving…' : pkg ? 'Save changes' : 'Add package'}</button>
        </div>
      </form>
    </div>
  );
}
