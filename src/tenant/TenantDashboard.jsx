import { useEffect, useState } from 'react';
import { fetchTenantDashboard } from '../api';
import { SkeletonCards, SkeletonBlock } from '../components/Skeleton';

const money = (n) => `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const compact = (n) => (n >= 100000 ? `₹${(n / 100000).toFixed(1).replace(/\.0$/, '')}L` : n >= 1000 ? `₹${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : `₹${Math.round(n)}`);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthName = (ym) => MONTHS[Number(ym.slice(5, 7)) - 1];
const day = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });

// A client's own dashboard: their designs and the sales of those designs
export default function TenantDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [hover, setHover] = useState(null);
  useEffect(() => { fetchTenantDashboard().then(setData).catch((e) => setError(e.message)); }, []);

  if (error) return <div className="notice">Could not load your dashboard: {error}</div>;
  if (!data) return <><SkeletonCards count={4} /><SkeletonBlock lines={6} title /></>;

  const max = Math.max(...data.months.map((m) => m.total), 1);
  const shown = hover != null ? data.months[hover] : null;
  return (
    <div className="tenant-dash">
      <div className="skel-cards">
        {[
          ['My designs', data.designs.total.toLocaleString('en-IN'), 'uploaded in all'],
          ['Sales', data.sales.count.toLocaleString('en-IN'), 'designs sold, all time'],
          ['Sales amount', money(data.sales.total), 'all time'],
          ['This month', money(data.sales.thisMonth), `${data.sales.thisMonthCount} ${data.sales.thisMonthCount === 1 ? 'sale' : 'sales'}`],
        ].map(([label, value, note]) => (
          <div key={label} className="skel-card tenant-kpi"><span className="muted">{label}</span><strong>{value}</strong><span className="muted">{note}</span></div>
        ))}
      </div>

      <section className="panel dash-panel">
        <header className="panel-head"><h3>Sales, last 12 months</h3><p>Amount of your designs sold each month</p></header>
        <div className="bars">
          <div className="bars-readout" aria-live="polite">
            {shown ? <><strong>{monthName(shown.month)} {shown.month.slice(0, 4)}</strong> · {money(shown.total)} <span className="muted">({shown.sales} {shown.sales === 1 ? 'sale' : 'sales'})</span></> : <span className="muted">Hover a month to see its sales</span>}
          </div>
          <div className="bars-plot" style={{ height: 220 }}>
            {data.months.map((m, i) => (
              <div key={m.month} className={`bar-col${hover === i ? ' hot' : ''}`} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0} aria-label={`${monthName(m.month)}: ${money(m.total)}`}>
                <span className="bar-total">{m.total ? compact(m.total) : ''}</span>
                <div className="bar-stack" style={{ height: `${(m.total / max) * 100}%` }}>{m.total > 0 && <span className="seg designs" style={{ flex: 1 }} />}</div>
                <span className="bar-label">{monthName(m.month)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="dash-grid">
        <section className="panel dash-panel">
          <header className="panel-head"><h3>Latest sales</h3></header>
          {data.recent.length === 0 ? <p className="empty-line">No sales yet.</p> : (
            <div className="table-wrap"><table><thead><tr><th>Date</th><th>Design</th><th className="num">Amount</th></tr></thead>
              <tbody>{data.recent.map((r) => <tr key={r.id}><td data-label="Date">{day(r.paid_at)}</td><td data-label="Design">{r.design_name || '—'}</td><td data-label="Amount" className="num cell-strong">{money(r.amount)}</td></tr>)}</tbody></table></div>
          )}
        </section>
        <section className="panel dash-panel">
          <header className="panel-head"><h3>My designs by style</h3></header>
          <div className="table-wrap"><table><thead><tr><th>Style</th><th className="num">Designs</th></tr></thead>
            <tbody>{data.designs.byCategory.map((c) => <tr key={c.key}><td data-label="Style">{c.label}</td><td data-label="Designs" className="num">{c.count}</td></tr>)}</tbody></table></div>
        </section>
      </div>
    </div>
  );
}
