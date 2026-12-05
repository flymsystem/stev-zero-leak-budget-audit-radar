// The audit engine: a pure function from (claims, budget config, reviewer
// decisions) to verdicts and totals. No randomness, no clock, no I/O.
// Claims are processed in filing order, so the first claim on a payment is
// the original and every later copy is the duplicate.

import { RULES, SEVERITY_WEIGHT } from './rules.js';
import { gstinProblem } from './gstin.js';
import { daysBetween, isIsoDate, shortDate } from './dates.js';
import { formatINR } from './money.js';
import { hamming, similarityPct } from './imagehash.js';

const norm = (s) => String(s || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export function auditOrder(a, b) {
  if (a.claimedAt !== b.claimedAt) return a.claimedAt < b.claimedAt ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

export function auditClaims(claims, config, decisions = {}) {
  const ordered = [...claims].sort(auditOrder);
  const limits = new Map(config.categories.map((c) => [c.name, c.limit]));
  const used = new Map(config.categories.map((c) => [c.name, 0]));
  const vendorsByGstin = new Map(config.vendors.map((v) => [v.gstin, v]));
  const breachedCategories = new Set();

  const firstByRef = new Map();
  const firstByBill = new Map();
  const screenshots = [];
  const earlier = [];
  const rows = [];

  for (const tx of ordered) {
    const flags = [];
    const flag = (rule, reason, relatedId = null) =>
      flags.push({ rule, reason, relatedId, label: RULES[rule].label, severity: RULES[rule].severity, hard: RULES[rule].hard });

    // 1. Input sanity
    const ref = String(tx.ref || '').trim();
    const datesOk = isIsoDate(tx.txnDate) && isIsoDate(tx.receiptDate) && isIsoDate(String(tx.claimedAt || '').slice(0, 10));
    if (!Number.isInteger(tx.amount) || tx.amount <= 0) flag('BAD_INPUT', 'Amount must be more than ₹0.');
    if (!limits.has(tx.category)) flag('BAD_INPUT', `"${tx.category}" is not a budget category.`);
    if (!datesOk) flag('BAD_INPUT', 'One of the dates is missing or not a real date.');
    if (!norm(tx.claimant)) flag('BAD_INPUT', 'Claimant name is missing.');

    // 2. UPI reference: format, then duplicates
    if (!/^\d{12}$/.test(ref)) {
      flag('REF_FORMAT', `"${ref || 'blank'}" is not a 12-digit UPI reference.`);
    } else if (firstByRef.has(ref)) {
      const o = firstByRef.get(ref);
      flag('DUP_REF', `Reference ${ref} was already claimed on ${o.id} by ${o.claimant} (${formatINR(o.amount)}).`, o.id);
    } else {
      firstByRef.set(ref, tx);
    }

    // 3. Screenshot fingerprint (perceptual hash, survives compression and small crops)
    if (tx.shotHash) {
      const match = screenshots.find((s) => hamming(s.hash, tx.shotHash) <= config.screenshotMatchBits);
      if (match) {
        const pct = similarityPct(match.hash, tx.shotHash);
        flag('DUP_SCREENSHOT', `Payment screenshot matches the one already filed on ${match.tx.id} by ${match.tx.claimant} (${pct}% similar).`, match.tx.id);
      }
      screenshots.push({ hash: tx.shotHash, tx });
    }

    // 4. Same bill claimed again under a different reference
    if (datesOk) {
      const billKey = `${norm(tx.vendor)}|${tx.amount}|${tx.txnDate}`;
      const o = firstByBill.get(billKey);
      if (o && o.ref !== ref) {
        const where = norm(o.group) !== norm(tx.group) ? ` in ${o.group}` : '';
        flag('SPLIT_DOUBLE', `${tx.vendor} bill of ${formatINR(tx.amount)} paid ${shortDate(tx.txnDate)} was already claimed on ${o.id} by ${o.claimant}${where}.`, o.id);
      } else if (!o) {
        firstByBill.set(billKey, tx);
      }
    }

    // 5. Dates
    if (datesOk) {
      const claimedDay = tx.claimedAt.slice(0, 10);
      if (tx.txnDate > config.today) {
        flag('FUTURE_DATE', `Payment is dated ${shortDate(tx.txnDate)}, but today is ${shortDate(config.today)}.`);
      } else if (claimedDay < tx.txnDate) {
        flag('CLAIM_BEFORE_PAYMENT', `Claim was filed on ${shortDate(claimedDay)} for a payment dated ${shortDate(tx.txnDate)}. The screenshot date looks edited.`);
      }
      const gap = Math.abs(daysBetween(tx.receiptDate, tx.txnDate));
      if (gap > config.dateToleranceDays) {
        flag('DATE_MISMATCH', `Vendor bill is dated ${shortDate(tx.receiptDate)}, but the UPI payment is dated ${shortDate(tx.txnDate)} (${gap} day${gap === 1 ? '' : 's'} apart).`);
      }
      if (tx.txnDate < config.budgetStart || tx.txnDate > config.budgetEnd) {
        flag('OUT_OF_WINDOW', `Payment on ${shortDate(tx.txnDate)} is outside the budget period (${shortDate(config.budgetStart)} to ${shortDate(config.budgetEnd)}).`);
      }
    }

    // 6. Vendor identity
    const gstin = String(tx.gstin || '').trim().toUpperCase();
    const gstErr = gstinProblem(gstin);
    if (gstErr) {
      flag('GSTIN_INVALID', `${gstErr}.`);
    } else {
      const reg = vendorsByGstin.get(gstin);
      if (reg && norm(reg.name) !== norm(tx.vendor)) {
        flag('VENDOR_MISMATCH', `GSTIN ${gstin} is registered to ${reg.name}, not ${tx.vendor}.`);
      } else if (!reg) {
        flag('VENDOR_UNREGISTERED', `${tx.vendor} is not on the approved vendor list.`);
      }
    }

    // 7. Splitting one payment to stay under the sign-off limit
    const T = config.signoffLimit;
    if (datesOk && tx.amount < T) {
      const pair = earlier.find((e) =>
        norm(e.claimant) === norm(tx.claimant) && norm(e.vendor) === norm(tx.vendor) &&
        e.amount < T && e.amount + tx.amount >= T && Math.abs(daysBetween(e.txnDate, tx.txnDate)) <= 2);
      if (pair) {
        flag('THRESHOLD_SPLIT', `${tx.claimant} paid ${tx.vendor} ${formatINR(pair.amount)} (${pair.id}) and ${formatINR(tx.amount)} within 2 days: ${formatINR(pair.amount + tx.amount)} together, over the ${formatINR(T)} sign-off limit.`, pair.id);
      }
    }

    // 8. Verdict, then the budget lock (only money that would actually be approved counts)
    const decision = decisions[tx.id];
    const hasHard = flags.some((f) => f.hard);
    let status;
    if (decision?.action === 'reject') {
      status = 'rejected';
    } else if (flags.length && !(decision?.action === 'override' && !hasHard)) {
      status = 'disputed';
    } else {
      const spent = used.get(tx.category);
      const limit = limits.get(tx.category);
      if (spent + tx.amount > limit) {
        flag('BUDGET_BREACH', `Approving this takes ${tx.category} to ${formatINR(spent + tx.amount)} of its ${formatINR(limit)} limit (${formatINR(spent + tx.amount - limit)} over). Category locked.`);
        breachedCategories.add(tx.category);
        status = 'disputed';
      } else {
        used.set(tx.category, spent + tx.amount);
        status = flags.length ? 'overridden' : 'approved';
      }
    }

    const risk = Math.min(100, flags.reduce((sum, f) => sum + SEVERITY_WEIGHT[f.severity], 0));
    rows.push({ tx, status, flags, risk, decision: decision || null });
    earlier.push(tx);
  }

  return { rows, ...summarise(rows, config, used, breachedCategories) };
}

function summarise(rows, config, used, breached) {
  const sumWhere = (pred) => rows.filter(pred).reduce((s, r) => s + r.tx.amount, 0);
  const budget = config.categories.reduce((s, c) => s + c.limit, 0);
  const approved = [...used.values()].reduce((s, v) => s + v, 0);

  const categories = config.categories.map((c) => {
    const spent = used.get(c.name);
    const held = sumWhere((r) => r.status === 'disputed' && r.tx.category === c.name);
    const ratio = spent / c.limit;
    const state = breached.has(c.name) || spent >= c.limit ? 'locked' : ratio >= config.warnAt ? 'warning' : 'ok';
    return { name: c.name, limit: c.limit, used: spent, remaining: c.limit - spent, held, ratio, state };
  });

  const ruleCounts = {};
  for (const r of rows) for (const f of r.flags) if (r.status !== 'approved') ruleCounts[f.rule] = (ruleCounts[f.rule] || 0) + 1;

  return {
    totals: {
      budget,
      approved,
      remaining: budget - approved,
      held: sumWhere((r) => r.status === 'disputed'),
      rejected: sumWhere((r) => r.status === 'rejected'),
      claims: rows.length,
      flagged: rows.filter((r) => r.status === 'disputed' || r.status === 'rejected').length,
    },
    categories,
    ruleCounts,
  };
}
