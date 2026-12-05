import { useState } from 'react';
import { toPaise } from '../engine/money.js';
import { gstinProblem } from '../engine/gstin.js';
import { VENDORS } from '../data/fest.js';

const freshRef = () => '4129' + String(Math.floor(Math.random() * 1e8)).padStart(8, '0');

const blank = (today) => ({
  claimant: '', group: 'Samagra Core', vendor: '', gstin: '', category: 'Prizes',
  amount: '', ref: '', txnDate: today, receiptDate: today, note: '',
});

// Ready-made claims for the demo: one honest, the rest each break one rule.
const EXAMPLES = (today) => ({
  honest: { label: 'Honest claim', form: { claimant: 'Nikhil Joseph', group: 'Samagra Core', vendor: VENDORS.trophy.name, gstin: VENDORS.trophy.gstin, category: 'Prizes', amount: '2400', ref: freshRef(), txnDate: today, receiptDate: today, note: 'Certificates' } },
  dupRef: { label: 'Reused UPI reference', form: { claimant: 'Pooja Reddy', group: 'Food Committee', vendor: VENDORS.food.name, gstin: VENDORS.food.gstin, category: 'Food & Hospitality', amount: '12400.50', ref: '412907650013', txnDate: '2026-11-07', receiptDate: '2026-11-07', note: 'Lunch, day 1' } },
  screenshot: { label: 'Forwarded screenshot', shot: 'samples/upi-kalpana-whatsapp.jpg', form: { claimant: 'Aditya Rao', group: 'Publicity Squad', vendor: VENDORS.print.name, gstin: VENDORS.print.gstin, category: 'Printing', amount: '4200', ref: freshRef(), txnDate: today, receiptDate: today, note: 'Banners' } },
  fakeGst: { label: 'Fake vendor GSTIN', form: { claimant: 'Tanvi Desai', group: 'Decor Team', vendor: 'Shree Balaji Decorators', gstin: '29AABCS1429B1Z9', category: 'Decor', amount: '1800', ref: freshRef(), txnDate: today, receiptDate: today, note: 'Drapes' } },
  date: { label: 'Bill and payment dates differ', form: { claimant: 'Kabir Shah', group: 'Samagra Core', vendor: VENDORS.tempo.name, gstin: VENDORS.tempo.gstin, category: 'Logistics', amount: '1500', ref: freshRef(), txnDate: today, receiptDate: '2026-11-18', note: 'Old bill' } },
  budget: { label: 'Over the stage budget', form: { claimant: 'Rohan Iyer', group: 'Samagra Core', vendor: VENDORS.lights.name, gstin: VENDORS.lights.gstin, category: 'Stage & Sound', amount: '4500', ref: freshRef(), txnDate: today, receiptDate: today, note: 'Extra moving heads' } },
});

export default function ClaimForm({ config, onSubmit }) {
  const [form, setForm] = useState(() => blank(config.today));
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const examples = EXAMPLES(config.today);

  const set = (k) => (e) => {
    const value = e.target.value;
    setForm((f) => {
      const next = { ...f, [k]: value };
      if (k === 'vendor') {
        const known = config.vendors.find((v) => v.name.toLowerCase() === value.trim().toLowerCase());
        if (known) next.gstin = known.gstin;
      }
      if (k === 'txnDate' && f.receiptDate === f.txnDate) next.receiptDate = value;
      return next;
    });
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const fillExample = async (key) => {
    if (!key) return;
    const ex = examples[key];
    setForm({ ...blank(config.today), ...ex.form });
    setErrors({});
    if (ex.shot) {
      const blob = await (await fetch(ex.shot)).blob();
      setFile(new File([blob], ex.shot.split('/').pop(), { type: blob.type }));
    } else {
      setFile(null);
    }
  };

  const validate = () => {
    const er = {};
    if (!form.claimant.trim()) er.claimant = 'Who paid?';
    if (!form.vendor.trim()) er.vendor = 'Vendor name is required';
    try { if (toPaise(form.amount) <= 0) er.amount = 'Must be more than ₹0'; } catch (e) { er.amount = 'Use a rupee amount like 1250 or 1250.50'; }
    if (!form.ref.trim()) er.ref = 'Copy the 12-digit UPI reference from the screenshot';
    if (!form.txnDate) er.txnDate = 'Required';
    if (!form.receiptDate) er.receiptDate = 'Required';
    return er;
  };

  const submit = async (e) => {
    e.preventDefault();
    const er = validate();
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      await onSubmit({ ...form, gstin: form.gstin.trim().toUpperCase(), ref: form.ref.trim(), amount: toPaise(form.amount) }, file);
      setForm(blank(config.today));
      setFile(null);
    } finally {
      setBusy(false);
    }
  };

  const gstHint = form.gstin.trim() ? gstinProblem(form.gstin) : null;

  return (
    <form className="panel claim-form" onSubmit={submit} noValidate>
      <div className="panel-head">
        <h2>File a claim</h2>
        <select className="examples" value="" onChange={(e) => fillExample(e.target.value)} aria-label="Fill with an example">
          <option value="">Fill with an example…</option>
          {Object.entries(examples).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>

      <div className="grid2">
        <Field label="Claimant" error={errors.claimant}><input value={form.claimant} onChange={set('claimant')} placeholder="Name of the person who paid" /></Field>
        <Field label="Team or group"><input value={form.group} onChange={set('group')} list="groups" /></Field>
      </div>
      <datalist id="groups">{['Samagra Core', 'Decor Team', 'Food Committee', 'Publicity Squad'].map((g) => <option key={g} value={g} />)}</datalist>

      <div className="grid2">
        <Field label="Vendor" error={errors.vendor}><input value={form.vendor} onChange={set('vendor')} list="vendors" placeholder="Pick or type" /></Field>
        <Field label="Vendor GSTIN" error={gstHint && 'Checksum fails, will be flagged'}><input className="mono" value={form.gstin} onChange={set('gstin')} maxLength={15} placeholder="15 characters" /></Field>
      </div>
      <datalist id="vendors">{config.vendors.map((v) => <option key={v.gstin} value={v.name} />)}</datalist>

      <div className="grid2">
        <Field label="Category">
          <select value={form.category} onChange={set('category')}>
            {config.categories.map((c) => <option key={c.name}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Amount (₹)" error={errors.amount}><input className="mono" inputMode="decimal" value={form.amount} onChange={set('amount')} placeholder="0.00" /></Field>
      </div>

      <Field label="UPI reference (UTR)" error={errors.ref}><input className="mono" value={form.ref} onChange={set('ref')} placeholder="12 digits, from the payment screenshot" /></Field>

      <div className="grid2">
        <Field label="Paid on (UPI screenshot)" error={errors.txnDate}><input type="date" value={form.txnDate} onChange={set('txnDate')} /></Field>
        <Field label="Bill date (vendor receipt)" error={errors.receiptDate}><input type="date" value={form.receiptDate} onChange={set('receiptDate')} /></Field>
      </div>

      <Field label="Payment screenshot (optional)">
        <label className="file">
          <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0] || null)} />
          <span>{file ? file.name : 'Choose image'}</span>
        </label>
      </Field>

      <button className="btn primary wide" disabled={busy}>{busy ? 'Auditing…' : 'Submit claim'}</button>
      <p className="hint">Every claim runs through all 14 checks the moment you submit. The filing time is recorded automatically.</p>
    </form>
  );
}

function Field({ label, error, children }) {
  return (
    <label className={`field ${error ? 'has-error' : ''}`}>
      <span className="field-label">{label}</span>
      {children}
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}
