// GSTIN validation. The 15th character of every real GSTIN is a checksum of
// the first 14, so a made-up number on a fake vendor bill almost always fails.

const CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const FORMAT = /^[0-3][0-9][A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export function gstinCheckChar(first14) {
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const product = CHARS.indexOf(first14[i]) * (i % 2 === 0 ? 1 : 2);
    sum += Math.floor(product / 36) + (product % 36);
  }
  return CHARS[(36 - (sum % 36)) % 36];
}

/** Returns null when valid, otherwise a short reason. */
export function gstinProblem(gstin) {
  const g = String(gstin || '').trim().toUpperCase();
  if (!g) return 'No GSTIN on the bill';
  if (!FORMAT.test(g)) return `GSTIN ${g} is not in the 15-character GST format`;
  const expected = gstinCheckChar(g.slice(0, 14));
  if (g[14] !== expected) return `GSTIN ${g} fails the checksum (last character should be ${expected})`;
  return null;
}

/** Build a valid GSTIN from its first 14 characters (used for sample data and tests). */
export function withCheckChar(first14) {
  return first14 + gstinCheckChar(first14);
}
