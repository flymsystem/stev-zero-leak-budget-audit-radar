// Dates are kept as plain "YYYY-MM-DD" strings so results never depend on the
// viewer's timezone. Claim timestamps are "YYYY-MM-DDTHH:mm" in IST.

const DAY = 86400000;

export function dayNumber(isoDate) {
  const [y, m, d] = isoDate.slice(0, 10).split('-').map(Number);
  return Date.UTC(y, m - 1, d) / DAY;
}

export function daysBetween(a, b) {
  return dayNumber(b) - dayNumber(a);
}

export function isIsoDate(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && !Number.isNaN(dayNumber(s));
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-11-24" -> "24 Nov" */
export function shortDate(isoDate) {
  const [, m, d] = isoDate.slice(0, 10).split('-').map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}
