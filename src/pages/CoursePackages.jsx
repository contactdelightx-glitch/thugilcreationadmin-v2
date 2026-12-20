import { useCallback, useEffect, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { AddSquareIcon, Delete02Icon, ArrowUp01Icon, ArrowDown01Icon, Cancel01Icon } from '@hugeicons/core-free-icons';
import { fetchCourses, fetchCoursePackages, saveCoursePackages } from '../api';
import { SkeletonCards } from '../components/Skeleton';

const money = (n) => `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const blankPackage = () => ({ name: '', tagline: '', price: '', includes_certificate: false, includes_doubt_support: false, is_popular: false, is_active: true, features: [{ text: '', note: '', included: true }] });
const toForm = (p) => ({ ...p, price: String(p.price), tagline: p.tagline || '', features: (p.features || []).map((f) => ({ text: f.text, note: f.note || '', included: f.included !== false })) });

// The plans a course is sold as. Each has a price, what it includes and a checklist the customer sees.
// With one plan the customer goes straight to payment; with several they pick one.
export default function CoursePackages() {
  const [courses, setCourses] = useState(null);
  const [courseId, setCourseId] = useState('');
  const [list, setList] = useState(null); // the plans being edited
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => { fetchCourses().then((c) => { setCourses(c); if (c[0]) setCourseId(String(c[0].id)); }).catch((e) => setError(e.message)); }, []);
  const load = useCallback((id) => {
    setList(null); setDirty(false); setError('');
    fetchCoursePackages(id).then((d) => setList(d.map(toForm))).catch((e) => setError(e.message));
  }, []);
  useEffect(() => { if (courseId) load(courseId); }, [courseId, load]);

  const edit = (fn) => { setList((l) => fn(l)); setDirty(true); setNotice(''); };
  const setPkg = (i, patch) => edit((l) => l.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const setFeature = (i, k, patch) => edit((l) => l.map((p, j) => (j === i ? { ...p, features: p.features.map((f, m) => (m === k ? { ...f, ...patch } : f)) } : p)));
  const move = (arr, from, to) => { const a = [...arr]; const [x] = a.splice(from, 1); a.splice(to, 0, x); return a; };

  async function save() {
    setSaving(true); setError(''); setNotice('');
    try {
      const body = list.map((p) => ({ ...p, price: p.price === '' ? '' : Number(p.price) }));
      const saved = await saveCoursePackages(courseId, body);
      setList(saved.data.map(toForm)); setDirty(false);
      setNotice(saved.data.length === 1 ? 'Saved. This course has one package, so customers go straight to payment.' : 'Saved. Customers see these packages now.');
    } catch (e) { setError(e.message); } finally { setSaving(false); }
  }

  return (
    <div className="clients">
      <div className="toolbar">
        <label className="field" style={{ minWidth: 320, margin: 0 }}><span>Course</span>
          <select value={courseId} onChange={(e) => { if (!dirty || window.confirm('Leave without saving your changes?')) setCourseId(e.target.value); }}>
            {(courses || []).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </label>
        <span className="muted client-summary">One package = customers go straight to payment. Two or more = they pick a package first.</span>
        <button className="btn primary with-icon" disabled={!list || list.length >= 6} onClick={() => edit((l) => [...l, blankPackage()])}>
          <HugeiconsIcon icon={AddSquareIcon} size={18} strokeWidth={1.5} /> Add package
        </button>
      </div>

      {error && <div className="notice">{error}</div>}
      {notice && <div className="notice done"><span>{notice}</span><button className="btn small" onClick={() => setNotice('')}>Dismiss</button></div>}
      {!list && !error && <SkeletonCards count={4} />}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16, alignItems: 'start' }}>
        {(list || []).map((p, i) => (
          <section key={p.id || `new-${i}`} className="kpi" style={{ display: 'block', padding: 16, opacity: p.is_active ? 1 : 0.65 }}>
            <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
              <button type="button" className="act" title="Move left" disabled={i === 0} onClick={() => edit((l) => move(l, i, i - 1))}><HugeiconsIcon icon={ArrowUp01Icon} size={16} strokeWidth={1.6} /></button>
              <button type="button" className="act" title="Move right" disabled={i === list.length - 1} onClick={() => edit((l) => move(l, i, i + 1))}><HugeiconsIcon icon={ArrowDown01Icon} size={16} strokeWidth={1.6} /></button>
              <button type="button" className="act danger" title="Remove package" disabled={list.length === 1} onClick={() => edit((l) => l.filter((_, j) => j !== i))}><HugeiconsIcon icon={Delete02Icon} size={16} strokeWidth={1.6} /></button>
            </div>
            <div className="form-grid">
              <label className="field"><span>Name</span><input value={p.name} maxLength={60} placeholder="e.g. Standard" onChange={(e) => setPkg(i, { name: e.target.value })} /></label>
              <label className="field"><span>Price (₹)</span><input type="number" min="0" step="1" inputMode="decimal" value={p.price} placeholder="e.g. 8999" onChange={(e) => setPkg(i, { price: e.target.value })} /></label>
              <label className="field full"><span>Line under the name</span><input value={p.tagline} maxLength={160} placeholder="e.g. Perfect for verified certification" onChange={(e) => setPkg(i, { tagline: e.target.value })} /></label>
              <label className="field"><span>Includes the certificate</span>
                <select value={p.includes_certificate ? 'yes' : 'no'} onChange={(e) => setPkg(i, { includes_certificate: e.target.value === 'yes' })}><option value="no">No</option><option value="yes">Yes</option></select>
              </label>
              <label className="field"><span>Includes doubt support</span>
                <select value={p.includes_doubt_support ? 'yes' : 'no'} onChange={(e) => setPkg(i, { includes_doubt_support: e.target.value === 'yes' })}><option value="no">No</option><option value="yes">Yes (can ask doubts)</option></select>
              </label>
              <label className="field"><span>“Most popular” tag</span>
                <select value={p.is_popular ? 'yes' : 'no'} onChange={(e) => edit((l) => l.map((x, j) => ({ ...x, is_popular: j === i ? e.target.value === 'yes' : e.target.value === 'yes' ? false : x.is_popular })))}><option value="no">No tag</option><option value="yes">Show tag</option></select>
              </label>
              <label className="field"><span>Shown to customers</span>
                <select value={p.is_active ? 'on' : 'off'} onChange={(e) => setPkg(i, { is_active: e.target.value === 'on' })}><option value="on">On</option><option value="off">Off</option></select>
              </label>
            </div>

            <h4 className="sub-title" style={{ marginTop: 12 }}>Checklist customers see</h4>
            {p.features.map((f, k) => (
              <div key={k} style={{ display: 'grid', gridTemplateColumns: '92px 1fr auto', gap: 6, marginBottom: 6, alignItems: 'center' }}>
                <select value={f.included ? 'yes' : 'no'} aria-label="Included or not" onChange={(e) => setFeature(i, k, { included: e.target.value === 'yes' })}><option value="yes">✓ Included</option><option value="no">✕ Not in this</option></select>
                <div style={{ display: 'grid', gap: 4 }}>
                  <input value={f.text} maxLength={120} placeholder="e.g. Full core video lectures" onChange={(e) => setFeature(i, k, { text: e.target.value })} />
                  <input value={f.note} maxLength={120} placeholder="Small note under it (optional)" onChange={(e) => setFeature(i, k, { note: e.target.value })} />
                </div>
                <button type="button" className="act" aria-label="Remove point" onClick={() => edit((l) => l.map((x, j) => (j === i ? { ...x, features: x.features.filter((_, m) => m !== k) } : x)))}><HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={2} /></button>
              </div>
            ))}
            <button type="button" className="btn small" disabled={p.features.length >= 15} onClick={() => edit((l) => l.map((x, j) => (j === i ? { ...x, features: [...x.features, { text: '', note: '', included: true }] } : x)))}>+ Add checklist point</button>
            <p className="muted" style={{ marginBottom: 0 }}>{p.price !== '' && Number.isFinite(Number(p.price)) ? `Customers pay ${money(p.price)}${p.is_active ? '' : ' (off: hidden)'}.` : ''}</p>
          </section>
        ))}
      </div>

      {list && (
        <div className="modal-btns" style={{ justifyContent: 'flex-start', marginTop: 16 }}>
          <button className="btn primary" disabled={saving || !dirty} onClick={save}>{saving ? 'Saving…' : 'Save packages'}</button>
          {dirty && <button className="btn" disabled={saving} onClick={() => load(courseId)}>Discard changes</button>}
        </div>
      )}
    </div>
  );
}
