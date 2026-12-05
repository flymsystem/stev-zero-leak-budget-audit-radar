import { useState } from 'react';
import { formatINR } from '../engine/money.js';
import { shortDate } from '../engine/dates.js';

export const STATUS_TEXT = { approved: 'Approved', overridden: 'Approved by override', disputed: 'Held', rejected: 'Rejected' };

export default function ClaimsTable({ rows, onSelect, fresh }) {
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');

  if (!rows.length) return <div className="empty"><p>No claims yet. File one on the left, import a CSV, or load the sample log.</p></div>;

  const q = query.trim().toLowerCase();
  const shown = rows
    .filter((r) => filter === 'all' || (filter === 'held' ? r.status === 'disputed' || r.status === 'rejected' : r.status === 'approved' || r.status === 'overridden'))
    .filter((r) => !q || [r.tx.id, r.tx.ref, r.tx.vendor, r.tx.claimant, r.tx.category].some((v) => String(v).toLowerCase().includes(q)))
    .slice()
    .reverse();

  return (
    <>
      <div className="table-tools">
        <div className="seg" role="group" aria-label="Filter claims">
          {[['all', 'All'], ['ok', 'Approved'], ['held', 'Held']].map(([k, l]) => (
            <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l}</button>
          ))}
        </div>
        <input className="search" type="search" placeholder="Search ID, UPI ref, vendor or name" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="table-wrap">
        <table className="claims">
          <thead>
            <tr><th>ID</th><th>Claimant</th><th>Vendor</th><th>Category</th><th>Paid</th><th className="num">Amount</th><th>Verdict</th></tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.tx.id} className={`${r.status} ${fresh.includes(r.tx.id) ? 'fresh' : ''}`} onClick={() => onSelect(r.tx.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onSelect(r.tx.id)}>
                <td className="mono">{r.tx.id}</td>
                <td>{r.tx.claimant}<small>{r.tx.group}</small></td>
                <td>{r.tx.vendor}</td>
                <td>{r.tx.category}</td>
                <td>{shortDate(r.tx.txnDate)}</td>
                <td className="num mono">{formatINR(r.tx.amount)}</td>
                <td>
                  <span className={`pill ${r.status}`}>{STATUS_TEXT[r.status]}</span>
                  {r.flags.length > 0 && r.status !== 'approved' && <small className="why">{r.flags[0].label}{r.flags.length > 1 ? ` +${r.flags.length - 1}` : ''}</small>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!shown.length && <div className="empty"><p>No claims match.</p></div>}
      </div>
    </>
  );
}
