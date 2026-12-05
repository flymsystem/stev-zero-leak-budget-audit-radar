import { useState } from 'react';
import { dayNumber, shortDate } from '../engine/dates.js';
import { formatINR, formatINRShort } from '../engine/money.js';

// Cumulative approved spend over the budget period, against what would have
// been paid out if every claim had gone through unchecked. The shaded gap is
// the leak the audit stopped.

const W = 760, H = 300, PAD = { l: 8, r: 8, t: 26, b: 30 };

export default function SpendChart({ rows, config, category }) {
  const [hover, setHover] = useState(null);
  const inCat = (r) => category === 'All' || r.tx.category === category;
  const budget = category === 'All'
    ? config.categories.reduce((s, c) => s + c.limit, 0)
    : config.categories.find((c) => c.name === category).limit;

  const start = dayNumber(config.budgetStart);
  const end = Math.max(dayNumber(config.budgetEnd), ...rows.map((r) => dayNumber(r.tx.txnDate)));
  const days = end - start;

  const paid = rows.filter((r) => inCat(r) && (r.status === 'approved' || r.status === 'overridden'));
  const all = rows.filter(inCat);
  const series = (list) => {
    const byDay = new Array(days + 1).fill(0);
    list.forEach((r) => {
      const d = Math.min(days, Math.max(0, dayNumber(r.tx.txnDate) - start));
      byDay[d] += r.tx.amount;
    });
    let run = 0;
    return byDay.map((v) => (run += v));
  };
  const actual = series(paid);
  const unchecked = series(all);
  const top = Math.max(budget, unchecked[days] || 0) * 1.08 || 1;

  const x = (d) => PAD.l + (d / days) * (W - PAD.l - PAD.r);
  const y = (v) => PAD.t + (1 - v / top) * (H - PAD.t - PAD.b);
  const path = (s) => s.map((v, d) => `${d ? 'L' : 'M'}${x(d).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const lastDay = Math.min(days, Math.max(...rows.map((r) => dayNumber(r.tx.txnDate) - start), 0));
  const trim = (s) => s.slice(0, lastDay + 1);
  const gap = `${path(trim(unchecked))}L${trim(actual).map((v, d) => `${x(d).toFixed(1)},${y(v).toFixed(1)}`).reverse().join('L')}Z`;
  const area = `${path(trim(actual))}L${x(lastDay)},${y(0)}L${x(0)},${y(0)}Z`;

  const ticks = [];
  for (let d = 0; d <= days; d += 7) ticks.push(d);
  const held = rows.filter((r) => inCat(r) && r.status === 'disputed' && dayNumber(r.tx.txnDate) >= start && dayNumber(r.tx.txnDate) <= end);

  const overBy = (unchecked[days] || 0) - budget;

  return (
    <div className="spend">
      <svg viewBox={`0 0 ${W} ${H}`} className="spend-svg" role="img"
        aria-label={`Approved spend ${formatINR(actual[days] || 0)} against budget ${formatINR(budget)}. Without the audit spend would be ${formatINR(unchecked[days] || 0)}.`}
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          const d = Math.round(((e.clientX - box.left) / box.width * W - PAD.l) / (W - PAD.l - PAD.r) * days);
          setHover(Math.max(0, Math.min(lastDay, d)));
        }}>
        <defs>
          <linearGradient id="spend-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2f6bff" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#2f6bff" stopOpacity="0" />
          </linearGradient>
          <pattern id="leak-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" stroke="#e5484d" strokeOpacity="0.35" strokeWidth="2" />
          </pattern>
          <filter id="glow" x="-10%" y="-30%" width="120%" height="160%">
            <feGaussianBlur stdDeviation="5" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        <line x1={PAD.l} x2={W - PAD.r} y1={y(budget)} y2={y(budget)} className="budget-line" />
        <text x={W - PAD.r} y={y(budget) - 8} textAnchor="end" className="chart-note">Budget {formatINRShort(budget)}</text>

        <path d={gap} fill="url(#leak-hatch)" />
        <path d={path(trim(unchecked))} className="unchecked-line" />
        <path d={area} fill="url(#spend-area)" />
        <path d={path(trim(actual))} className="actual-line" filter="url(#glow)" />

        {held.map((r) => {
          const d = dayNumber(r.tx.txnDate) - start;
          return <circle key={r.tx.id} cx={x(d)} cy={y(unchecked[d])} r="3.5" className="held-dot"><title>{`${r.tx.id} held: ${formatINR(r.tx.amount)}`}</title></circle>;
        })}

        {ticks.map((d) => (
          <text key={d} x={x(d)} y={H - 8} textAnchor={d === 0 ? 'start' : 'middle'} className="tick">
            {shortDate(new Date((start + d) * 86400000).toISOString())}
          </text>
        ))}

        {hover !== null && (
          <g className="hover">
            <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={H - PAD.b} />
            <circle cx={x(hover)} cy={y(actual[hover])} r="5" />
          </g>
        )}
      </svg>

      <div className="spend-legend">
        <span><i className="lg actual" /> Approved spend</span>
        <span><i className="lg unchecked" /> If every claim were paid</span>
        <span><i className="lg gap" /> Leak stopped</span>
        {hover !== null ? (
          <span className="spend-read">
            {shortDate(new Date((start + hover) * 86400000).toISOString())}: <b>{formatINR(actual[hover])}</b> approved
          </span>
        ) : overBy > 0 ? (
          <span className="spend-read bad">Without the audit: {formatINR(overBy)} over budget</span>
        ) : null}
      </div>
    </div>
  );
}
