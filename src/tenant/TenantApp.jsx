import { useEffect, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Logout03Icon, Menu01Icon, Cancel01Icon, SidebarLeftIcon, DashboardSquare01Icon, UserAccountIcon, Wallet01Icon, PaintBoardIcon } from '@hugeicons/core-free-icons';
import { fetchTenantMenu } from '../api';
import TenantDashboard from './TenantDashboard';
import TenantAccount from './TenantAccount';
import TenantPayments from './TenantPayments';
import TenantDesigns from './TenantDesigns';

// The tenant admin: a client's own page, in the same look as the admin. The menu is NOT decided here: it is whatever the
// backend answers for this client (the super admin chooses it), and the backend refuses any page that is not on that list.
const PAGES = { dashboard: TenantDashboard, account: TenantAccount, payments: TenantPayments, designs: TenantDesigns };
const ICONS = { dashboard: DashboardSquare01Icon, account: UserAccountIcon, payments: Wallet01Icon, designs: PaintBoardIcon };
const MOBILE = '(max-width: 768px)';

export default function TenantApp({ admin, onLogout }) {
  const [menu, setMenu] = useState(null); // null = still asking the backend
  const [error, setError] = useState('');
  const [active, setActive] = useState(null);
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    fetchTenantMenu()
      .then((r) => { setMenu(r.items); setActive((a) => a || r.items[0]?.key || null); })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    const mq = window.matchMedia(MOBILE);
    const onChange = (e) => !e.matches && setOpen(false);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toggle = () => (window.matchMedia(MOBILE).matches ? setOpen((o) => !o) : setCollapsed((c) => !c));
  const Page = active && PAGES[active];
  const title = menu?.find((m) => m.key === active)?.label || 'Home';

  return (
    <div className={`layout${collapsed ? ' collapsed' : ''}${open ? ' open' : ''}`}>
      <div className="overlay" onClick={() => setOpen(false)} />
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-text">My Studio</span>
          <button className="icon-btn close-btn" onClick={() => setOpen(false)} aria-label="Close menu"><HugeiconsIcon icon={Cancel01Icon} size={20} strokeWidth={1.5} /></button>
        </div>
        <nav className="nav">
          {menu === null && !error && Array.from({ length: 4 }, (_, i) => <div key={i} className="nav-item"><i className="skel" style={{ width: '70%' }} /></div>)}
          {(menu || []).map(({ key, label }) => (
            <button key={key} className={`nav-item${active === key ? ' active' : ''}`} onClick={() => { setActive(key); setOpen(false); }} title={collapsed ? label : undefined}>
              <HugeiconsIcon icon={ICONS[key] || DashboardSquare01Icon} size={20} strokeWidth={1.5} />
              <span className="label">{label}</span>
            </button>
          ))}
        </nav>
        <button className="nav-item logout" title={collapsed ? 'Logout' : undefined} onClick={onLogout}>
          <HugeiconsIcon icon={Logout03Icon} size={20} strokeWidth={1.5} />
          <span className="label">Logout</span>
        </button>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-btn" onClick={toggle} aria-label="Toggle sidebar"><HugeiconsIcon icon={open || !collapsed ? SidebarLeftIcon : Menu01Icon} size={20} strokeWidth={1.5} /></button>
            <h1>{title}</h1>
          </div>
          <span className="muted tenant-who">{admin.email}</span>
        </header>
        <section className="content">
          {error && <div className="notice">Could not load your menu: {error}</div>}
          {menu && menu.length === 0 && <div className="card">No pages are available for your account yet. Please contact Thugil Creation.</div>}
          {Page && <Page key={active} />}
        </section>
      </main>
    </div>
  );
}
