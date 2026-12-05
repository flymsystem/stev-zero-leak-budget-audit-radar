// Tamper seal. Approved claims are chained with SHA-256: each entry's hash
// covers the entry and the hash before it. The seal is saved with the data;
// if anyone edits the saved ledger outside the app, the recomputed chain no
// longer matches and the first broken entry is named.

export async function sha256Hex(text) {
  const buf = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const canonical = (tx) => [tx.id, tx.ref, tx.amount, tx.category, tx.vendor, tx.txnDate, tx.claimant].join('|');

export async function sealLedger(approvedClaims) {
  let prev = '0'.repeat(64);
  const entries = [];
  for (const tx of approvedClaims) {
    prev = await sha256Hex(`${prev}|${canonical(tx)}`);
    entries.push({ id: tx.id, hash: prev });
  }
  return { head: prev, entries };
}

/** Returns null if the seals agree, else the first entry that differs. */
export function findBreak(saved, current) {
  const now = new Map(current.entries.map((e) => [e.id, e.hash]));
  for (const e of saved.entries) {
    if (!now.has(e.id)) return { id: e.id, kind: 'removed' };
    if (now.get(e.id) !== e.hash) return { id: e.id, kind: 'changed' };
  }
  if (current.entries.length !== saved.entries.length) {
    const added = current.entries.find((e) => !saved.entries.some((s) => s.id === e.id));
    return { id: added?.id ?? '?', kind: 'added' };
  }
  return null;
}

/** Fingerprint of a whole audit result, used to prove replays are identical. */
export function verdictText(result) {
  return JSON.stringify([
    result.rows.map((r) => [r.tx.id, r.status, r.flags.map((f) => f.rule)]),
    result.totals,
  ]);
}
