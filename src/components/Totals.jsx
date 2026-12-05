import { formatINR } from '../engine/money.js';

export default function Totals({ totals }) {
  const usedPct = totals.budget ? Math.round((totals.approved / totals.budget) * 100) : 0;
  return (
    <section className="totals" aria-label="Budget totals">
      <div className="stat">
        <span className="stat-label">Fest budget</span>
        <span className="stat-value">{formatINR(totals.budget)}</span>
        <span className="stat-sub">6 categories, locked at their limits</span>
      </div>
      <div className="stat">
        <span className="stat-label">Approved spend</span>
        <span className="stat-value">{formatINR(totals.approved)}</span>
        <span className="stat-sub">{usedPct}% of budget, {totals.claims - totals.flagged} claims</span>
      </div>
      <div className="stat strong">
        <span className="stat-label">Remaining balance</span>
        <span className="stat-value">{formatINR(totals.remaining)}</span>
        <span className="stat-sub">Updates the moment a claim clears</span>
      </div>
      <div className={`stat ${totals.held ? 'danger' : ''}`}>
        <span className="stat-label">Held in vault</span>
        <span className="stat-value">{formatINR(totals.held)}</span>
        <span className="stat-sub">{totals.flagged} claim{totals.flagged === 1 ? '' : 's'} stopped before payout</span>
      </div>
    </section>
  );
}
