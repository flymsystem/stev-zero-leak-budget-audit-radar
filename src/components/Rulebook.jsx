import { useState } from 'react';
import { RULES, RULE_ORDER } from '../engine/rules.js';
import { auditClaims } from '../engine/audit.js';
import { sha256Hex, verdictText } from '../engine/seal.js';
import { formatINR } from '../engine/money.js';

const SEV = { critical: 'Critical', high: 'High', medium: 'Medium' };

export default function Rulebook({ config, claims, decisions, ruleCounts }) {
  const [proof, setProof] = useState(null);

  // Replay the full audit 100 times on shuffled copies of the log.
  // Deterministic logic means every replay must produce the same fingerprint.
  const replay = async () => {
    setProof({ running: true });
    const base = await sha256Hex(verdictText(auditClaims(claims, config, decisions)));
    let same = 0;
    const t0 = performance.now();
    for (let i = 0; i < 100; i++) {
      const shuffled = [...claims].sort(() => Math.random() - 0.5);
      if ((await sha256Hex(verdictText(auditClaims(shuffled, config, decisions)))) === base) same++;
    }
    setProof({ same, base, ms: Math.round(performance.now() - t0) });
  };

  return (
    <div className="rules">
      <div className="proof">
        <div>
          <strong>Determinism check</strong>
          <p>Runs the whole audit 100 times with the claims in random order and compares the results.</p>
        </div>
        <button className="btn" onClick={replay} disabled={!claims.length || proof?.running}>{proof?.running ? 'Replaying…' : 'Replay audit 100 times'}</button>
        {proof && !proof.running && (
          <p className={`proof-out ${proof.same === 100 ? 'ok' : 'bad'}`}>
            {proof.same} of 100 replays matched in {proof.ms} ms. Fingerprint <span className="mono">{proof.base.slice(0, 16)}</span>
          </p>
        )}
      </div>

      <table className="rule-table">
        <thead><tr><th>Check</th><th>Severity</th><th>Can override</th><th className="num">Caught</th></tr></thead>
        <tbody>
          {RULE_ORDER.map((id) => (
            <tr key={id}>
              <td><strong>{RULES[id].label}</strong><small>{RULES[id].about}</small></td>
              <td><span className={`sev ${RULES[id].severity}`}>{SEV[RULES[id].severity]}</span></td>
              <td>{RULES[id].hard ? 'No' : 'With a reason'}</td>
              <td className="num mono">{ruleCounts[id] || 0}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="hint">
        Settings: sign-off needed above {formatINR(config.signoffLimit)}, budget period {config.budgetStart} to {config.budgetEnd},
        category warning at {Math.round(config.warnAt * 100)}%, bill and payment dates must match exactly,
        screenshots match when {64 - config.screenshotMatchBits} of 64 fingerprint bits agree.
      </p>
    </div>
  );
}
