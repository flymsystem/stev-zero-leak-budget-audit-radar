import { useState } from 'react';
import { formatINR } from '../engine/money.js';
import { useCountUp } from '../hooks/useCountUp.js';
import SpendChart from './SpendChart.jsx';

function Money({ paise, start, className }) {
  const v = useCountUp(paise, { start });
  const [rupees, frac] = formatINR(v).split('.');
  return <span className={className}>{rupees}<span className="frac">.{frac}</span></span>;
}

export default function Hero({ result, config, started, actions, onSelect }) {
  const [category, setCategory] = useState('All');
  const { totals } = result;
  const usedPct = totals.budget ? Math.round((totals.approved / totals.budget) * 100) : 0;
  const latest = result.rows.filter((r) => r.status === 'disputed').slice(-3).reverse();
  const empty = !result.rows.length;

  return (
    <section className="hero glass" id="overview">
      <div className="hero-left">
        <p className="eyebrow">Samagra 2026 fest treasury</p>
        <h1 className="hero-title">Zero Leak Budget Audit Radar</h1>
        <p className="hero-desc">
          Every expense claim from the fest committees is checked against 14 rules the moment it is filed.
          Duplicate UPI payments, edited dates, double-claimed bills and fake vendors are held in a review vault.
          Categories lock at their limits.
        </p>
        <p className="hero-clue">Decoded from the clue <span className="mono">OREZ KAEL TEGDUB TIDUA RADAR</span>, each word read backwards.</p>

        <div className="bench">
          <div><b>{totals.claims}</b><span>Claims audited</span></div>
          <div><b className={totals.flagged ? 'bad' : ''}>{totals.flagged}</b><span>Held or rejected</span></div>
          <div><b>14</b><span>Checks per claim</span></div>
          <div><b>{usedPct}%</b><span>Budget used</span></div>
        </div>
      </div>

      <div className="hero-right">
        <div className="hero-top">
          <div>
            <p className="eyebrow">Remaining balance</p>
            <Money paise={totals.remaining} start={started} className="big-number" />
            <p className="hero-sub">
              <span className="up">{formatINR(totals.approved)}</span> approved of {formatINR(totals.budget)}
              {totals.held > 0 && <>, <span className="down">{formatINR(totals.held)}</span> held in the vault</>}
            </p>
          </div>
          <div className="hero-actions">{actions}</div>
        </div>

        <div className="chips" role="group" aria-label="Chart category">
          {['All', ...config.categories.map((c) => c.name)].map((c) => (
            <button key={c} className={category === c ? 'on' : ''} onClick={() => setCategory(c)}>{c === 'All' ? 'All' : c.split(' ')[0]}</button>
          ))}
        </div>

        {empty ? (
          <div className="hero-empty">
            <p>No claims yet. Load the sample log to watch 28 claims get audited, or file your own below.</p>
          </div>
        ) : (
          <SpendChart rows={result.rows} config={config} category={category} />
        )}

        {latest.length > 0 && (
          <div className="insights">
            {latest.map((r) => (
              <button key={r.tx.id} className="insight" onClick={() => onSelect(r.tx.id)}>
                <span className="insight-icon" aria-hidden="true">
                  <svg viewBox="0 0 20 20" width="18" height="18"><path d="M10 3 2.5 16.5h15L10 3Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /><path d="M10 8.2v3.6M10 14v.1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
                </span>
                <span className="insight-body">
                  <span className="insight-head">{r.flags[0].label}</span>
                  <span className="insight-text"><span className="mono">{r.tx.id}</span> {r.tx.claimant}, {formatINR(r.tx.amount)}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
