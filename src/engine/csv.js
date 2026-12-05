// CSV import/export for transaction logs. Amounts are written in rupees and
// converted to exact paise on the way in.

import { toPaise, formatINR } from './money.js';

export const CSV_COLUMNS = ['id', 'ref', 'claimant', 'group', 'vendor', 'gstin', 'category', 'amount', 'txnDate', 'receiptDate', 'claimedAt', 'note'];

function parseLine(line) {
  const out = [];
  let cur = '', quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') quoted = false;
      else cur += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { out.push(cur); cur = ''; }
    else cur += c;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

/** Returns { claims, errors }. Bad rows are reported by line number, never silently dropped. */
export function parseClaimsCsv(text, nextId) {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return { claims: [], errors: ['The file is empty.'] };
  const head = parseLine(lines[0]).map((h) => h.trim());
  const missing = CSV_COLUMNS.filter((c) => !['id', 'note', 'gstin', 'group'].includes(c) && !head.includes(c));
  if (missing.length) return { claims: [], errors: [`Missing columns: ${missing.join(', ')}`] };

  const claims = [], errors = [];
  lines.slice(1).forEach((line, i) => {
    const cells = parseLine(line);
    const row = Object.fromEntries(head.map((h, j) => [h, cells[j] ?? '']));
    try {
      claims.push({
        id: row.id || nextId(),
        ref: row.ref,
        claimant: row.claimant,
        group: row.group,
        vendor: row.vendor,
        gstin: row.gstin.toUpperCase(),
        category: row.category,
        amount: toPaise(row.amount),
        txnDate: row.txnDate,
        receiptDate: row.receiptDate || row.txnDate,
        claimedAt: row.claimedAt,
        note: row.note,
      });
    } catch (e) {
      errors.push(`Line ${i + 2}: ${e.message}`);
    }
  });
  return { claims, errors };
}

const cell = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));

/** Audit report: every claim with its verdict and reasons. */
export function auditReportCsv(result) {
  const head = ['id', 'status', 'amount', 'category', 'vendor', 'claimant', 'ref', 'txnDate', 'reasons'];
  const lines = result.rows.map((r) => [
    r.tx.id, r.status, formatINR(r.tx.amount), r.tx.category, r.tx.vendor, r.tx.claimant, r.tx.ref, r.tx.txnDate,
    r.flags.map((f) => `${f.label}: ${f.reason}`).join(' | '),
  ].map(cell).join(','));
  return [head.join(','), ...lines].join('\n');
}
