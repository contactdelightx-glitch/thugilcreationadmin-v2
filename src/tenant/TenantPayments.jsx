import { fetchTenantPayments } from '../api';
import useInfiniteList from '../useInfiniteList';
import ScrollFooter from '../components/ScrollFooter';
import { SkeletonRows } from '../components/Skeleton';

const LIMIT = 30;
const CATEGORY = { butta: 'Butta', brocade: 'Brocade', border: 'Border', pallu: 'Pallu', pattern: 'Pattern', full_set: 'Full Set', free_image: 'Free Image' };
const money = (n) => `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const fmtDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
const fmtTime = (d) => new Date(d).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });

// The paid sales of a client's own designs (no customer details)
export default function TenantPayments() {
  const list = useInfiniteList(({ offset, limit, signal }) => fetchTenantPayments({ offset, limit, signal }), [], LIMIT, (r) => r.id);
  const { items, loading, error } = list;
  return (
    <div>
      {error && <div className="notice">Could not load your payment history: {error}</div>}
      <div className={`table-wrap${loading && items.length ? ' loading' : ''}`}>
        <table>
          <thead><tr><th>Date</th><th>Order</th><th>Design</th><th>Style</th><th className="num">Amount</th><th>Payment</th></tr></thead>
          <tbody>
            {loading && items.length === 0 && !error && <SkeletonRows cols={6} />}
            {!loading && !error && items.length === 0 && <tr className="empty"><td colSpan={6}>No payments yet. They appear here when someone buys one of your designs.</td></tr>}
            {items.map((r) => (
              <tr key={r.id}>
                <td data-label="Date">{fmtDate(r.paid_at)} <span className="muted">{fmtTime(r.paid_at)}</span></td>
                <td data-label="Order" className="cell-strong">#{r.order_id}</td>
                <td data-label="Design">{r.design_name || '—'}</td>
                <td data-label="Style">{CATEGORY[r.category] || r.category}</td>
                <td data-label="Amount" className="num cell-strong">{money(r.amount)}</td>
                <td data-label="Payment"><span className="status active">Paid</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ScrollFooter list={list} noun="payments" />
    </div>
  );
}
