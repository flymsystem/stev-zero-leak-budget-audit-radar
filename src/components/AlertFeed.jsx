import { formatINR } from '../engine/money.js';

export default function AlertFeed({ rows, onSelect, fresh, empty, onLoad }) {
  const held = rows.filter((r) => r.status === 'disputed').slice().reverse();

  return (
    <div className="panel alerts-panel">
      <div className="panel-head">
        <h2>Live alerts</h2>
        <span className={`count ${held.length ? 'bad' : ''}`}>{held.length}</span>
      </div>
      {empty ? (
        <div className="empty">
          <p>No claims yet. Load the sample log to see 28 real-looking claims audited, with 12 frauds planted in them.</p>
          <button className="btn primary" onClick={onLoad}>Load sample log</button>
        </div>
      ) : held.length === 0 ? (
        <div className="empty"><p>Nothing suspicious. Every claim so far passed all 14 checks.</p></div>
      ) : (
        <ul className="alerts">
          {held.map((r) => (
            <li key={r.tx.id} className={`alert ${fresh.includes(r.tx.id) ? 'fresh' : ''}`}>
              <button onClick={() => onSelect(r.tx.id)}>
                <div className="alert-top">
                  <strong>{r.flags[0].label}</strong>
                  <span className="mono">{r.tx.id}</span>
                </div>
                <p>{r.flags[0].reason}</p>
                <div className="alert-meta">
                  <span>{r.tx.claimant}</span>
                  <span className="amt">{formatINR(r.tx.amount)}</span>
                  {r.flags.length > 1 && <span className="more">+{r.flags.length - 1} more</span>}
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
