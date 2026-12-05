import { useEffect } from 'react';
import { formatINR } from '../engine/money.js';
import { shortDate } from '../engine/dates.js';
import { STATUS_TEXT } from './ClaimsTable.jsx';
import { DecisionBox } from './Vault.jsx';

export default function ClaimDetail({ row, rows, onClose, onDecide, onReopen, onSelect }) {
  const { tx } = row;
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const related = [...new Set(row.flags.map((f) => f.relatedId).filter(Boolean))]
    .map((id) => rows.find((r) => r.tx.id === id))
    .filter(Boolean);
  const shotMatch = related.find((r) => r.tx.thumb && row.flags.some((f) => f.rule === 'DUP_SCREENSHOT' && f.relatedId === r.tx.id));

  return (
    <div className="overlay" onClick={onClose}>
      <aside className="detail" role="dialog" aria-modal="true" aria-label={`Claim ${tx.id}`} onClick={(e) => e.stopPropagation()}>
        <header className="detail-head">
          <div>
            <span className="mono muted">{tx.id}</span>
            <h3>{formatINR(tx.amount)} to {tx.vendor}</h3>
          </div>
          <span className={`pill ${row.status}`}>{STATUS_TEXT[row.status]}</span>
          <button className="close" onClick={onClose} aria-label="Close">×</button>
        </header>

        {row.flags.length > 0 && (
          <ul className="reasons">
            {row.flags.map((f, i) => (
              <li key={i} className={f.severity}>
                <strong>{f.label}</strong>
                <span>{f.reason}</span>
                {f.relatedId && <button className="link mono" onClick={() => onSelect(f.relatedId)}>Open {f.relatedId}</button>}
              </li>
            ))}
          </ul>
        )}
        {row.flags.length === 0 && <p className="clean">Passed all 14 checks.</p>}

        {(tx.thumb || shotMatch) && (
          <div className="shots">
            {shotMatch && <figure><img src={shotMatch.tx.thumb} alt={`Screenshot on ${shotMatch.tx.id}`} /><figcaption>Original, {shotMatch.tx.id}</figcaption></figure>}
            {tx.thumb && <figure><img src={tx.thumb} alt={`Screenshot on ${tx.id}`} /><figcaption>{shotMatch ? 'This claim' : 'Payment screenshot'}</figcaption></figure>}
          </div>
        )}

        <dl className="facts">
          <dt>Claimant</dt><dd>{tx.claimant}, {tx.group}</dd>
          <dt>Category</dt><dd>{tx.category}</dd>
          <dt>UPI reference</dt><dd className="mono">{tx.ref}</dd>
          <dt>Vendor GSTIN</dt><dd className="mono">{tx.gstin || 'None'}</dd>
          <dt>Payment date</dt><dd>{shortDate(tx.txnDate)} {tx.txnDate.slice(0, 4)}</dd>
          <dt>Bill date</dt><dd>{shortDate(tx.receiptDate)} {tx.receiptDate.slice(0, 4)}</dd>
          <dt>Filed</dt><dd>{tx.claimedAt.replace('T', ' at ')} IST</dd>
          {tx.note && <><dt>Note</dt><dd>{tx.note}</dd></>}
          <dt>Risk score</dt><dd>{row.risk} of 100</dd>
        </dl>

        <DecisionBox row={row} onDecide={onDecide} onReopen={onReopen} />
      </aside>
    </div>
  );
}
