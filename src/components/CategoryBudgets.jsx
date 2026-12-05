import { formatINR } from '../engine/money.js';

const STATE_TEXT = { ok: 'Open', warning: 'Over 80%', locked: 'Locked' };

export default function CategoryBudgets({ categories }) {
  return (
    <div className="panel">
      <div className="panel-head">
        <h2>Category budgets</h2>
        <span className="muted">Approved of limit</span>
      </div>
      <ul className="cats">
        {categories.map((c) => {
          const pct = Math.min(100, c.ratio * 100);
          const heldPct = Math.min(100 - pct, (c.held / c.limit) * 100);
          return (
            <li key={c.name} className={`cat ${c.state}`}>
              <div className="cat-row">
                <span className="cat-name">{c.name}</span>
                <span className={`cat-state ${c.state}`}>{STATE_TEXT[c.state]}</span>
              </div>
              <div className="bar" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label={`${c.name} ${Math.round(pct)}% used`}>
                <span className="fill" style={{ width: `${pct}%` }} />
                {heldPct > 0 && <span className="held" style={{ left: `${pct}%`, width: `${heldPct}%` }} title={`${formatINR(c.held)} held in the vault`} />}
                <span className="mark" style={{ left: '80%' }} />
              </div>
              <div className="cat-nums">
                <span><b>{formatINR(c.used)}</b> of {formatINR(c.limit)}</span>
                <span>{formatINR(c.remaining)} left</span>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="hint">Striped red shows money held in the vault. It never counts as spent.</p>
    </div>
  );
}
