// Money is stored as integer paise everywhere. No floating point touches a
// balance, so approved amounts and totals stay exact to the paisa.

const AMOUNT_RE = /^\d{1,9}(\.\d{1,2})?$/;

/** Parse "₹1,23,456.5", "1234" or 1234.5 into integer paise. Throws on bad input. */
export function toPaise(input) {
  if (typeof input === 'number') {
    if (!Number.isFinite(input)) throw new Error('Amount is not a number');
    input = input.toFixed(2);
  }
  const clean = String(input).trim().replace(/^Rs\.?/i, '').replace(/[₹,\s]/g, '');
  if (!AMOUNT_RE.test(clean)) throw new Error(`"${input}" is not a valid rupee amount`);
  const [rupees, frac = ''] = clean.split('.');
  return Number(rupees) * 100 + Number(frac.padEnd(2, '0'));
}

const grouping = new Intl.NumberFormat('en-IN');

/** 1240050 -> "₹12,400.50" with Indian digit grouping. */
export function formatINR(paise) {
  const sign = paise < 0 ? '-' : '';
  const abs = Math.abs(paise);
  const rupees = grouping.format(Math.trunc(abs / 100));
  return `${sign}₹${rupees}.${String(abs % 100).padStart(2, '0')}`;
}

/** Whole-rupee form for headline numbers: 18700000 -> "₹1,87,000". Paise shown only when present. */
export function formatINRShort(paise) {
  return paise % 100 === 0 ? formatINR(paise).slice(0, -3) : formatINR(paise);
}
