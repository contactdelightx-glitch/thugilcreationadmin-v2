import { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Mail01Icon, LockPasswordIcon, ViewIcon, ViewOffIcon } from '@hugeicons/core-free-icons';
import { adminLogin } from '../api';

// The admin sign-in page: shown until an admin has logged in
export default function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try { onLogin(await adminLogin(email.trim(), password)); }
    catch (err) { setError(err.message); setBusy(false); }
  }

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={submit}>
        <h1>Admin login</h1>
        <p className="login-sub">Sign in to manage Thugil Creation.</p>
        <label className="login-field">
          <span>Email</span>
          <div className="login-input">
            <HugeiconsIcon icon={Mail01Icon} size={18} strokeWidth={1.5} />
            <input type="email" autoComplete="username" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
        </label>
        <label className="login-field">
          <span>Password</span>
          <div className="login-input">
            <HugeiconsIcon icon={LockPasswordIcon} size={18} strokeWidth={1.5} />
            <input type={show ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" className="login-eye" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow((s) => !s)}>
              <HugeiconsIcon icon={show ? ViewOffIcon : ViewIcon} size={18} strokeWidth={1.5} />
            </button>
          </div>
        </label>
        {error && <p className="login-error" role="alert">{error}</p>}
        <button type="submit" className="login-submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>
  );
}
