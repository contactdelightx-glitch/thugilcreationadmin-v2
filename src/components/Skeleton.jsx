// Grey placeholders shown while a page loads, in the shape of what is coming.

/** Table rows: put inside <tbody>. cols = how many columns the table has. */
export function SkeletonRows({ cols = 6, rows = 8 }) {
  return Array.from({ length: rows }, (_, r) => (
    <tr key={r} className="skel-row" aria-hidden="true">
      {Array.from({ length: Number(cols) || 1 }, (_, c) => <td key={c}><i className="skel" style={{ width: `${c === 0 ? 40 : 55 + ((r * 7 + c * 13) % 40)}%` }} /></td>)}
    </tr>
  ));
}

/** A block of text lines (a detail page, a small panel). */
export function SkeletonBlock({ lines = 3, title = false }) {
  return (
    <div className="skel-block" aria-hidden="true">
      {title && <i className="skel skel-title" />}
      {Array.from({ length: lines }, (_, i) => <i key={i} className="skel" style={{ width: `${i === lines - 1 ? 60 : 100}%` }} />)}
    </div>
  );
}

/** A whole page of cards (the dashboard). */
export function SkeletonCards({ count = 4 }) {
  return (
    <div className="skel-cards" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => <div key={i} className="skel-card"><i className="skel" style={{ width: '45%' }} /><i className="skel skel-big" /><i className="skel" style={{ width: '70%' }} /></div>)}
    </div>
  );
}
