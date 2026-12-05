# Zero Leak Budget Audit Radar

**Decoded topic:** the clue `OREZ KAEL TEGDUB TIDUA RADAR` is each word written backwards, which gives **ZERO LEAK BUDGET AUDIT RADAR**.

An expense-audit web app for college fest treasuries and student clubs. Every claim is checked against 14 fixed rules the moment it is filed. Suspicious claims never touch the budget: they go to the **Disputed / Review vault** with the exact reason, and each category locks at its limit so not a rupee goes over.

Built for Samagra 2026, Prompt & Build Round 2, Department of Computer Science, Christ University.

**Live app:** https://stev-zero-leak-radar.vercel.app

## What it catches

| Fraud in the brief | Check | How it decides |
|---|---|---|
| Duplicate UPI screenshots | Duplicate UPI reference | The same 12-digit UTR on a second claim |
| | Reused payment screenshot | 64-bit perceptual hash of the image. A cropped, brightened or WhatsApp-compressed copy still matches |
| Edited timestamps | Claimed before it was paid | Claim filed earlier than the payment date on the screenshot |
| | Bill and payment dates differ | Vendor bill date does not equal the UPI payment date |
| | Payment dated in the future, outside the budget period | Compared with today and the fest budget window |
| Split bills claimed twice across WhatsApp groups | Same bill claimed twice | Same vendor, amount and payment date under a different reference, by another person or group |
| | Split to avoid sign-off | Two payments by one person to one vendor within 2 days, each under ₹5,000, together over it |
| Fake vendor receipts | Fake or invalid GSTIN | The 15th character of a GSTIN is a checksum of the first 14. Invented numbers fail it |
| | GSTIN belongs to another vendor | GSTIN is real but registered to a different vendor name |
| | Vendor not on the approved list | Valid GSTIN, unknown vendor |
| Budget leaks | Category budget exceeded | Approving would cross the category limit, so the claim is held and the category is locked |
| | Invalid UPI reference, missing details | Format checks on every field |

Duplicate references, reused screenshots, invalid references and budget breaches are **hard rules**: a reviewer can only reject them. Other flags can be approved with a written reason, and the override is still checked against the budget.

## Why the numbers can be trusted

- **Deterministic engine.** `auditClaims(claims, config, decisions)` is a pure function with no randomness, clock or I/O. Claims are processed in filing order, so the first claim on a payment is the original and later copies are the duplicates. The Rules tab replays the whole audit 100 times on shuffled input and shows that every run gives the same SHA-256 fingerprint.
- **Exact money.** Every amount is stored as integer paise. No floating point touches a balance, so ₹12,400.50 stays ₹12,400.50.
- **Tamper seal.** Approved claims are chained with SHA-256, each hash covering the claim and the hash before it. If anyone edits the saved ledger outside the app, the seal breaks and the app names the claim that changed. Try it with **Test tamper seal**.
- **Audit trail.** Every claim, verdict, override and seal event is logged with an IST timestamp.

## Using it

1. **Load sample log** fills in 28 claims for Samagra 2026 with 12 frauds planted among them. All 12 are caught.
2. **File a claim** on the left, or pick a ready-made case from **Fill with an example** (honest claim, reused reference, forwarded screenshot, fake GSTIN, date mismatch, over budget).
3. **Import CSV** takes a transaction log in the format of `public/samples/claims-template.csv`. Bad rows are reported by line number.
4. Open the **Disputed / Review vault** to approve with a reason or reject.
5. **Export audit report** downloads every claim with its verdict and reasons.

Sample screenshots for testing are in `public/samples/`: `upi-kalpana-whatsapp.jpg` is a forwarded copy of `upi-kalpana.png`.

## Run it locally

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # 26 tests on the audit engine
npm run build
```

## Project layout

```
src/
  engine/          pure logic, no React
    audit.js       the 14 checks, verdicts, budget lock, totals
    rules.js       rulebook: labels, severity, which rules are hard
    money.js       integer-paise parsing and ₹ formatting
    gstin.js       GSTIN format and checksum
    imagehash.js   perceptual hash for payment screenshots
    seal.js        SHA-256 ledger chain and tamper detection
    csv.js         CSV import and audit report export
    dates.js       timezone-safe date maths
  data/fest.js     Samagra 2026 budget, vendor list, sample log
  state/store.js   localStorage persistence
  components/      React UI: radar, budgets, alerts, form, vault, trail, rules
tests/audit.test.js
```

Stack: React 19, Vite 7, Vitest. No backend. Data stays in the browser.
