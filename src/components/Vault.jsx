import { useState } from 'react';
import { formatINR } from '../engine/money.js';

// The Disputed / Review vault: every held claim with its reasons and the
// reviewer's two choices. Hard flags (duplicate payments, budget lock) can
// only be rejected.

export function DecisionBox({ row, onDecide, onReopen }) {
  const [note, setNote] = useState('');
  const hard = row.flags.find((f) => f.hard && f.rule !== 'BUDGET_BREACH');
  const budget = row.flags.find((f) => f.rule === 'BUDGET_BREACH');

  if (row.status === 'rejected' || row.status === 'overridden') {
    return (
      <div className="decision done">
        <span>{row.status === 'rejected' ? 'Rejected' : 'Approved by override'}{row.decision?.note ? `: “${row.decision.note}”` : ''}</span>
        <button className="btn ghost small" onClick={() => onReopen(row.tx.id)}>Undo</button>
      </div>
    );
  }
  if (row.status !== 'disputed') return null;

  return (
    <div className="decision">
      {hard ? (
        <p className="locked-note">Cannot be approved: {hard.label.toLowerCase()} is a hard rule.</p>
      ) : budget ? (
        <p className="locked-note">Cannot be approved while {row.tx.category} is locked. Raise the limit or reject.</p>
      ) : (
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Reason for approving anyway (required)" />
      )}
      <div className="decision-actions">
        {!hard && !budget && (
          <button className="btn small" disabled={note.trim().length < 4} onClick={() => onDecide(row.tx.id, 'override', note.trim())}>Approve anyway</button>
        )}
        <button className="btn danger small" onClick={() => onDecide(row.tx.id, 'reject', note.trim())}>Reject claim</button>
      </div>
    </div>
  );
}

export default function Vault({ rows, onSelect, onDecide, onReopen }) {
  const held = rows.filter((r) => r.status === 'disputed');
  const rejected = rows.filter((r) => r.status === 'rejected');
  const total = held.reduce((s, r) => s + r.tx.amount, 0);

  if (!held.length && !rejected.length) {
    return <div className="empty"><p>The vault is empty. Flagged claims land here with the reason they were stopped.</p></div>;
  }

  return (
    <div className="vault">
      <p className="vault-sum">
        <b>{held.length}</b> claim{held.length === 1 ? '' : 's'} under review, <b>{formatINR(total)}</b> held.
        {rejected.length > 0 && <> {rejected.length} rejected.</>}
      </p>
      {[...held, ...rejected].map((r) => (
        <article key={r.tx.id} className={`vault-item ${r.status}`}>
          <header>
            <button className="link mono" onClick={() => onSelect(r.tx.id)}>{r.tx.id}</button>
            <span className="v-who">{r.tx.claimant}, {r.tx.vendor}</span>
            <span className="v-amt mono">{formatINR(r.tx.amount)}</span>
            <span className="risk" title="Risk score from the severity of every flag">Risk {r.risk}</span>
          </header>
          <ul className="reasons">
            {r.flags.map((f, i) => (
              <li key={i} className={f.severity}>
                <strong>{f.label}</strong>
                <span>{f.reason}</span>
              </li>
            ))}
          </ul>
          <DecisionBox row={r} onDecide={onDecide} onReopen={onReopen} />
        </article>
      ))}
    </div>
  );
}
