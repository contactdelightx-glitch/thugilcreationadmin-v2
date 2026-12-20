import { useEffect, useState } from 'react';
import { fetchTenantAccount } from '../api';
import { SkeletonBlock } from '../components/Skeleton';

const money = (n) => `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const day = (iso) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '—');

// A client's own account details
export default function TenantAccount() {
  const [a, setA] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { fetchTenantAccount().then((r) => setA(r.account)).catch((e) => setError(e.message)); }, []);

  if (error) return <div className="notice">Could not load your account: {error}</div>;
  if (!a) return <SkeletonBlock lines={6} title />;
  const rows = [
    ['Email', a.email],
    ['Status', <span key="s" className={`status ${a.status === 'active' ? 'active' : 'suspended'}`}>{a.status[0].toUpperCase() + a.status.slice(1)}</span>],
    ['Member since', day(a.joined)],
    ['Designs uploaded', a.designs.toLocaleString('en-IN')],
    ['Designs sold', a.sales.count.toLocaleString('en-IN')],
    ['Sales amount', money(a.sales.total)],
    ['Last sale', day(a.lastSale)],
    ['Pages you can open', a.pages.join(', ') || '—'],
  ];
  return (
    <section className="panel dash-panel tenant-account">
      <header className="panel-head"><h3>My account</h3><p>To change your email or password, ask Thugil Creation.</p></header>
      <dl className="tenant-dl">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </section>
  );
}
