// Browser persistence. Everything lives in localStorage under one key, together
// with the tamper seal of the approved ledger.

const KEY = 'zero-leak-radar.v1';

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveState(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function clearState() {
  localStorage.removeItem(KEY);
}

/**
 * Demo of an outside edit: changes a stored approved amount directly in
 * localStorage, the way someone with devtools or database access might.
 */
export function tamperWithStorage(claimId, extraPaise) {
  const state = loadState();
  if (!state) return false;
  const tx = state.claims.find((c) => c.id === claimId);
  if (!tx) return false;
  tx.amount += extraPaise;
  saveState(state);
  return true;
}

let counter = 0;
export function nextClaimId(claims) {
  const max = claims.reduce((m, c) => Math.max(m, Number(String(c.id).replace(/\D/g, '')) || 0), 1000);
  counter = Math.max(counter, max) + 1;
  return `TX-${counter}`;
}

/** "2026-12-05T13:42" in IST, independent of the viewer's timezone. */
export function nowIST() {
  return new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 16);
}
