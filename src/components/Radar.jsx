import { formatINR } from '../engine/money.js';

// One sector per budget category. Approved claims sit on the outer ring;
// the riskier a held claim, the closer it sits to the centre.
const SIZE = 400, C = SIZE / 2, R = 168, SWEEP_S = 4;

const polar = (deg, r) => [C + r * Math.sin((deg * Math.PI) / 180), C - r * Math.cos((deg * Math.PI) / 180)];

export default function Radar({ rows, categories, onSelect, fresh }) {
  const span = 360 / categories.length;
  const byCat = Object.fromEntries(categories.map((c) => [c.name, []]));
  rows.forEach((r) => byCat[r.tx.category]?.push(r));

  const blips = [];
  categories.forEach((cat, ci) => {
    const list = byCat[cat.name];
    list.forEach((row, k) => {
      const angle = ci * span + 6 + ((k + 0.5) * (span - 12)) / list.length;
      const held = row.status === 'disputed' || row.status === 'rejected';
      const radius = held ? R * (0.16 + 0.55 * (1 - row.risk / 100)) + (k % 3) * 9 : R * (0.74 + ((k * 7) % 5) * 0.05);
      const size = Math.min(9, 3 + Math.sqrt(row.tx.amount / 100) / 28);
      blips.push({ row, angle, radius, size, held });
    });
  });

  const heldCount = blips.filter((b) => b.held).length;

  return (
    <div className="panel radar-panel">
      <div className="panel-head">
        <h2>Leak radar</h2>
        <span className="muted">{rows.length ? `${heldCount} held of ${rows.length}` : 'No claims yet'}</span>
      </div>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="radar" role="img" aria-label={`Radar of ${rows.length} claims, ${heldCount} held`}>
        <defs>
          <radialGradient id="radar-bg">
            <stop offset="0%" stopColor="#0f2a52" />
            <stop offset="100%" stopColor="#081a35" />
          </radialGradient>
          <linearGradient id="sweep" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#5cc8ff" stopOpacity="0" />
            <stop offset="100%" stopColor="#5cc8ff" stopOpacity="0.35" />
          </linearGradient>
        </defs>
        <circle cx={C} cy={C} r={R} fill="url(#radar-bg)" stroke="#2b4d7d" />
        {[0.25, 0.5, 0.75].map((f) => <circle key={f} cx={C} cy={C} r={R * f} fill="none" stroke="#1d3a64" />)}
        {categories.map((cat, i) => {
          const [x, y] = polar(i * span, R);
          const [lx, ly] = polar(i * span + span / 2, R + 18);
          return (
            <g key={cat.name}>
              <line x1={C} y1={C} x2={x} y2={y} stroke="#1d3a64" />
              <text x={lx} y={ly} className="sector-label" textAnchor="middle" dominantBaseline="middle">{cat.name.split(' ')[0]}</text>
            </g>
          );
        })}

        <g className="sweep" style={{ animationDuration: `${SWEEP_S}s` }}>
          <path d={`M ${C} ${C} L ${polar(-40, R)[0]} ${polar(-40, R)[1]} A ${R} ${R} 0 0 1 ${C} ${C - R} Z`} fill="url(#sweep)" />
          <line x1={C} y1={C} x2={C} y2={C - R} stroke="#8fdcff" strokeWidth="1.5" />
        </g>

        {blips.map(({ row, angle, radius, size, held }) => {
          const [x, y] = polar(angle, radius);
          const delay = (angle / 360) * SWEEP_S - SWEEP_S;
          return (
            <g key={row.tx.id} className={`blip ${held ? 'held' : 'ok'} ${fresh.includes(row.tx.id) ? 'fresh' : ''}`}
              onClick={() => onSelect(row.tx.id)} role="button" tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && onSelect(row.tx.id)}>
              <title>{`${row.tx.id}: ${row.tx.vendor}, ${formatINR(row.tx.amount)}${held ? ` (held: ${row.flags[0]?.label})` : ''}`}</title>
              {held && <circle cx={x} cy={y} r={size + 6} className="ring" style={{ animationDelay: `${delay}s`, animationDuration: `${SWEEP_S}s` }} />}
              <circle cx={x} cy={y} r={size} className="dot" style={{ animationDelay: `${delay}s`, animationDuration: `${SWEEP_S}s` }} />
            </g>
          );
        })}
        <circle cx={C} cy={C} r="3" fill="#8fdcff" />
      </svg>
      <div className="legend">
        <span><i className="key ok" /> Approved, outer ring</span>
        <span><i className="key held" /> Held, closer to centre means riskier</span>
      </div>
    </div>
  );
}
