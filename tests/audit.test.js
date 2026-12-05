import { describe, it, expect } from 'vitest';
import { auditClaims } from '../src/engine/audit.js';
import { FEST_CONFIG, trapDataset } from '../src/data/fest.js';
import { toPaise, formatINR } from '../src/engine/money.js';
import { gstinProblem, withCheckChar } from '../src/engine/gstin.js';
import { dHash, hamming } from '../src/engine/imagehash.js';
import { sealLedger, findBreak, verdictText } from '../src/engine/seal.js';
import { parseClaimsCsv } from '../src/engine/csv.js';

const config = { ...FEST_CONFIG, today: '2026-12-05' };

// Screenshot fingerprints as the browser would compute them: the forwarded
// copy differs from the original by a few bits.
const SHOT = { kalpana: 'c3a1f0e19c8e4d27', quickmove: '9b17c46e0f3a5d82' };
const nearCopy = (hex) => (BigInt('0x' + hex) ^ 0b1010011n).toString(16).padStart(16, '0');

function withShots(claims) {
  return claims.map((t) => {
    if (t.screenshot === 'samples/upi-kalpana.png') return { ...t, shotHash: SHOT.kalpana };
    if (t.screenshot === 'samples/upi-quickmove.png') return { ...t, shotHash: SHOT.quickmove };
    if (t.screenshot === 'samples/upi-quickmove-forwarded.jpg') return { ...t, shotHash: nearCopy(SHOT.quickmove) };
    return t;
  });
}

const run = (claims = withShots(trapDataset()), decisions = {}) => auditClaims(claims, config, decisions);
const row = (res, id) => res.rows.find((r) => r.tx.id === id);
const rules = (res, id) => row(res, id).flags.map((f) => f.rule);

describe('money', () => {
  it('keeps paise exact', () => {
    expect(toPaise('12,400.50')).toBe(1240050);
    expect(toPaise('₹0.1')).toBe(10);
    expect(toPaise(0.1) + toPaise(0.2)).toBe(toPaise(0.3));
    expect(formatINR(18700000)).toBe('₹1,87,000.00');
    expect(() => toPaise('12.345')).toThrow();
    expect(() => toPaise('abc')).toThrow();
  });
});

describe('GSTIN checksum', () => {
  it('accepts a correct GSTIN and rejects a one-character change', () => {
    const good = withCheckChar('29AAKFS4821Q1Z');
    expect(gstinProblem(good)).toBeNull();
    const bad = good.slice(0, 14) + (good[14] === 'A' ? 'B' : 'A');
    expect(gstinProblem(bad)).toMatch(/checksum/);
    expect(gstinProblem('12345')).toMatch(/format/);
  });
});

describe('screenshot fingerprint', () => {
  it('produces 64-bit hashes and measures distance', () => {
    const gray = Array.from({ length: 72 }, (_, i) => (i * 37) % 255);
    const h = dHash(gray);
    expect(h).toHaveLength(16);
    expect(hamming(h, h)).toBe(0);
    expect(hamming('0000000000000000', 'ffffffffffffffff')).toBe(64);
  });
});

describe('trap dataset: every planted fraud is caught', () => {
  const res = run();
  const expected = {
    'TX-1007': 'DUP_REF',
    'TX-1009': 'DATE_MISMATCH',
    'TX-1011': 'SPLIT_DOUBLE',
    'TX-1012': 'CLAIM_BEFORE_PAYMENT',
    'TX-1013': 'GSTIN_INVALID',
    'TX-1015': 'THRESHOLD_SPLIT',
    'TX-1016': 'VENDOR_MISMATCH',
    'TX-1017': 'DUP_SCREENSHOT',
    'TX-1018': 'REF_FORMAT',
    'TX-1019': 'OUT_OF_WINDOW',
    'TX-1025': 'BUDGET_BREACH',
    'TX-1026': 'FUTURE_DATE',
  };
  for (const [id, rule] of Object.entries(expected)) {
    it(`${id} is quarantined for ${rule}`, () => {
      expect(row(res, id).status).toBe('disputed');
      expect(rules(res, id)).toContain(rule);
      expect(row(res, id).flags.every((f) => f.reason.length > 10)).toBe(true);
    });
  }

  it('approves the 16 honest claims and nothing else', () => {
    const approved = res.rows.filter((r) => r.status === 'approved').map((r) => r.tx.id);
    expect(approved).toHaveLength(16);
    expect(approved.some((id) => expected[id])).toBe(false);
  });

  it('originals are kept, copies are flagged', () => {
    expect(row(res, 'TX-1003').status).toBe('approved');
    expect(row(res, 'TX-1010').status).toBe('approved');
    expect(row(res, 'TX-1006').status).toBe('approved');
  });

  it('totals are exact to the paisa', () => {
    expect(res.totals.budget).toBe(toPaise('187000'));
    expect(res.totals.approved).toBe(toPaise('158000.50'));
    expect(res.totals.remaining).toBe(toPaise('28999.50'));
    expect(res.totals.held).toBe(toPaise('62500.50'));
    const cat = Object.fromEntries(res.categories.map((c) => [c.name, c]));
    expect(cat['Stage & Sound'].used).toBe(toPaise('58950'));
    expect(cat['Stage & Sound'].state).toBe('locked');
    expect(cat['Decor'].state).toBe('warning');
    expect(cat['Food & Hospitality'].used).toBe(toPaise('35000.50'));
  });

  it('never lets any category go over its limit', () => {
    for (const c of res.categories) expect(c.used).toBeLessThanOrEqual(c.limit);
  });
});

describe('reviewer decisions', () => {
  it('a soft flag can be overridden, and it then counts against the budget', () => {
    const res = run(undefined, { 'TX-1009': { action: 'override', note: 'Bill was pre-printed' } });
    expect(row(res, 'TX-1009').status).toBe('overridden');
    expect(res.totals.approved).toBe(toPaise('161200.50'));
  });

  it('a hard flag cannot be overridden', () => {
    const res = run(undefined, { 'TX-1007': { action: 'override', note: 'trust me' } });
    expect(row(res, 'TX-1007').status).toBe('disputed');
  });

  it('an override that would breach the budget stays locked', () => {
    const big = { ...trapDataset()[0], id: 'TX-2000', ref: '499999999999', amount: toPaise('30000'), receiptDate: '2026-11-02', claimedAt: '2026-12-04T10:00' };
    const res = run([...withShots(trapDataset()), big], { 'TX-2000': { action: 'override' } });
    expect(row(res, 'TX-2000').status).toBe('disputed');
    expect(rules(res, 'TX-2000')).toContain('BUDGET_BREACH');
  });

  it('rejected claims stay out of the totals', () => {
    const res = run(undefined, { 'TX-1007': { action: 'reject' } });
    expect(row(res, 'TX-1007').status).toBe('rejected');
    expect(res.totals.approved).toBe(toPaise('158000.50'));
  });
});

describe('determinism', () => {
  it('shuffled input gives an identical verdict', () => {
    const claims = withShots(trapDataset());
    const base = verdictText(run(claims));
    for (let i = 0; i < 25; i++) {
      const shuffled = [...claims].sort(() => Math.random() - 0.5);
      expect(verdictText(run(shuffled))).toBe(base);
    }
  });
});

describe('tamper seal', () => {
  it('names the entry that was edited after sealing', async () => {
    const res = run();
    const approved = res.rows.filter((r) => r.status === 'approved').map((r) => r.tx);
    const saved = await sealLedger(approved);
    expect(findBreak(saved, await sealLedger(approved))).toBeNull();
    const edited = approved.map((t) => (t.id === 'TX-1005' ? { ...t, amount: t.amount + 100000 } : t));
    expect(findBreak(saved, await sealLedger(edited))).toEqual({ id: 'TX-1005', kind: 'changed' });
  });
});

describe('CSV import', () => {
  it('parses rows and reports bad ones by line', () => {
    const csv = 'ref,claimant,group,vendor,gstin,category,amount,txnDate,receiptDate,claimedAt,note\n' +
      '412999000111,Asha,Core,Trophy Point,X,Prizes,"1,250.75",2026-11-10,2026-11-10,2026-11-11T10:00,ok\n' +
      '412999000112,Asha,Core,Trophy Point,X,Prizes,12.345,2026-11-10,2026-11-10,2026-11-11T10:00,bad';
    let n = 0;
    const { claims, errors } = parseClaimsCsv(csv, () => `TX-${++n}`);
    expect(claims).toHaveLength(1);
    expect(claims[0].amount).toBe(125075);
    expect(errors[0]).toMatch(/Line 3/);
  });
});
