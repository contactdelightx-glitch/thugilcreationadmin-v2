import { useEffect, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Search01Icon } from '@hugeicons/core-free-icons';
import { fetchTenantDesigns } from '../api';
import useInfiniteList from '../useInfiniteList';
import ScrollFooter from '../components/ScrollFooter';

const LIMIT = 24;
const money = (n) => `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

// A client's own designs: preview picture, name and price (never the original file)
export default function TenantDesigns() {
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [cats, setCats] = useState([]);
  useEffect(() => { const t = setTimeout(() => setQuery(search.trim()), 300); return () => clearTimeout(t); }, [search]);

  const list = useInfiniteList(
    ({ offset, limit, signal }) => fetchTenantDesigns({ category, search: query, offset, limit, signal }).then((r) => { setCats(r.categories); return r; }),
    [category, query], LIMIT, (d) => `${d.category}-${d.id}`
  );
  const { items, total, loading, error } = list;
  const shown = cats.filter((c) => c.count > 0);

  return (
    <div className="client-designs">
      <div className="toolbar">
        <div className="search wide">
          <HugeiconsIcon icon={Search01Icon} size={18} strokeWidth={1.5} />
          <input placeholder="Search a design name" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {shown.length > 1 && (
          <div className="segmented">
            <button className={category === 'all' ? 'on' : ''} onClick={() => setCategory('all')}>All</button>
            {shown.map((c) => <button key={c.key} className={category === c.key ? 'on' : ''} onClick={() => setCategory(c.key)}>{c.label} ({c.count})</button>)}
          </div>
        )}
      </div>
      <div className="client-designs-head"><span className="muted">{loading && !items.length ? 'Loading…' : `${total.toLocaleString('en-IN')} ${total === 1 ? 'design' : 'designs'}${query ? ' found' : ''}`}</span></div>
      {error && <div className="notice">Could not load your designs: {error}</div>}
      <div className={`cd-grid${loading && items.length ? ' loading' : ''}`}>
        {loading && !items.length && !error && Array.from({ length: 8 }, (_, i) => <div key={i} className="image-skeleton" />)}
        {items.map((d) => (
          <figure key={`${d.category}-${d.id}`} className="cd-item">
            <div className="cd-img"><img src={d.image_url} alt={d.name || 'Design'} loading="lazy" referrerPolicy="origin" /></div>
            <figcaption title={d.name || ''}>{d.name || `Free design #${d.id}`}{Number(d.final_price) > 0 ? ` · ${money(d.final_price)}` : ' · Free'}</figcaption>
          </figure>
        ))}
      </div>
      {!loading && !error && items.length === 0 && <div className="empty-line">{query ? 'No designs match your search.' : 'You have no designs yet.'}</div>}
      <ScrollFooter list={list} noun="designs" />
    </div>
  );
}
