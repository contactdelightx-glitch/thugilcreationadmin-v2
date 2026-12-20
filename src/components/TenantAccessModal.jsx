import { useEffect, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Copy01Icon, Tick02Icon, MagicWand01Icon } from '@hugeicons/core-free-icons';
import { fetchDesignerMenu, saveDesignerMenu, setDesignerPassword } from '../api';
import { copyText } from '../clipboard';
import { SkeletonBlock } from './Skeleton';

// no look-alike characters (0/O, 1/l/I) so a password can be read out or retyped safely
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
const generate = (n = 14) => { const b = new Uint32Array(n); crypto.getRandomValues(b); return Array.from(b, (x) => ALPHABET[x % ALPHABET.length]).join(''); };

/**
 * What a client can do in their own admin page (the tenant admin): the pages in their menu, and their login password.
 * The menu is saved on the backend, which builds the client's menu from it and refuses any page that is switched off.
 */
export default function TenantAccessModal({ designer, onClose }) {
  const [pages, setPages] = useState(null); // [{ key, label, allowed }]
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState('');
  const [password, setPassword] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwDone, setPwDone] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => { fetchDesignerMenu(designer.id).then((r) => setPages(r.pages)).catch((e) => setError(e.message)); }, [designer.id]);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const toggle = (key) => { setSaved(''); setPages((p) => p.map((x) => (x.key === key ? { ...x, allowed: !x.allowed } : x))); };
  async function saveMenu() {
    setSaving(true); setError(''); setSaved('');
    try { const r = await saveDesignerMenu(designer.id, pages.filter((p) => p.allowed).map((p) => p.key)); setPages(r.pages); setSaved('Saved. The client sees this menu the next time the page loads.'); }
    catch (e) { setError(e.message); }
    setSaving(false);
  }
  async function savePassword() {
    setPwBusy(true); setError(''); setPwDone('');
    try { await setDesignerPassword(designer.id, password); setPwDone(password); }
    catch (e) { setError(e.message); }
    setPwBusy(false);
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h2>Tenant page access</h2>
        <p className="modal-user">{designer.email}</p>

        <h3 className="sub-title">Pages in their menu</h3>
        {!pages && !error && <SkeletonBlock lines={4} />}
        {pages && (
          <div className="access-list">
            {pages.map((p) => (
              <label key={p.key} className="access-row"><input type="checkbox" checked={p.allowed} onChange={() => toggle(p.key)} /> {p.label}</label>
            ))}
            <div className="modal-btns" style={{ justifyContent: 'flex-start' }}>
              <button className="btn primary" onClick={saveMenu} disabled={saving}>{saving ? 'Saving…' : 'Save menu'}</button>
            </div>
            {saved && <p className="muted">{saved}</p>}
          </div>
        )}

        <h3 className="sub-title" style={{ marginTop: 22 }}>Login password</h3>
        <p className="muted" style={{ marginTop: 0 }}>They sign in at the admin address with their email and this password. It is stored only as a hash, so copy it now.</p>
        {pwDone ? (
          <div className="access-row">
            <code>{pwDone}</code>
            <button className="btn small" onClick={async () => { if (await copyText(pwDone)) { setCopied(true); setTimeout(() => setCopied(false), 1500); } }}>
              <HugeiconsIcon icon={copied ? Tick02Icon : Copy01Icon} size={16} strokeWidth={1.5} /> {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        ) : (
          <div className="access-row">
            <input type="text" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" autoComplete="off" />
            <button className="btn small" type="button" onClick={() => setPassword(generate())}><HugeiconsIcon icon={MagicWand01Icon} size={16} strokeWidth={1.5} /> Generate</button>
            <button className="btn primary small" onClick={savePassword} disabled={pwBusy || password.length < 8}>{pwBusy ? 'Saving…' : 'Set password'}</button>
          </div>
        )}

        {error && <p className="modal-error">{error}</p>}
        <div className="modal-btns"><button className="btn" onClick={onClose}>Close</button></div>
      </div>
    </div>
  );
}
