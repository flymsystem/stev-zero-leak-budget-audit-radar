import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { auditClaims, auditOrder } from './engine/audit.js';
import { sealLedger, findBreak } from './engine/seal.js';
import { hashImage } from './engine/imagehash.js';
import { parseClaimsCsv, auditReportCsv } from './engine/csv.js';
import { formatINR } from './engine/money.js';
import { FEST_CONFIG, trapDataset, todayIST } from './data/fest.js';
import { loadState, saveState, clearState, tamperWithStorage, nextClaimId, nowIST } from './state/store.js';

import Intro from './components/Intro.jsx';
import TopNav from './components/TopNav.jsx';
import Hero from './components/Hero.jsx';
import Radar from './components/Radar.jsx';
import CategoryBudgets from './components/CategoryBudgets.jsx';
import AlertFeed from './components/AlertFeed.jsx';
import ClaimForm from './components/ClaimForm.jsx';
import ClaimsTable from './components/ClaimsTable.jsx';
import Vault from './components/Vault.jsx';
import AuditTrail from './components/AuditTrail.jsx';
import Rulebook from './components/Rulebook.jsx';
import ClaimDetail from './components/ClaimDetail.jsx';
import TamperBanner from './components/TamperBanner.jsx';
import Toast from './components/Toast.jsx';

const config = { ...FEST_CONFIG, today: todayIST() };
const approvedOf = (result) => result.rows.filter((r) => r.status === 'approved' || r.status === 'overridden').map((r) => r.tx);

function download(name, text, type = 'text/csv') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

export default function App() {
  const [claims, setClaims] = useState([]);
  const [decisions, setDecisions] = useState({});
  const [events, setEvents] = useState([]);
  const [seal, setSeal] = useState(null);
  const [tamper, setTamper] = useState(null);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState('claims');
  const [selected, setSelected] = useState(null);
  const [toast, setToast] = useState(null);
  const [freshIds, setFreshIds] = useState([]);
  const [introDone, setIntroDone] = useState(false);
  const [live, setLive] = useState(null); // { done, total } while the live feed runs
  const liveStop = useRef(false);
  const [font, setFont] = useState(() => document.documentElement.dataset.font || 'archivo');
  const fileInput = useRef(null);

  const result = useMemo(() => auditClaims(claims, config, decisions), [claims, decisions]);

  const log = useCallback((kind, text) => {
    setEvents((ev) => [{ at: nowIST(), kind, text }, ...ev].slice(0, 300));
  }, []);

  // Load saved state and check the tamper seal against what is actually stored.
  useEffect(() => {
    const saved = loadState();
    (async () => {
      if (saved) {
        setClaims(saved.claims || []);
        setDecisions(saved.decisions || {});
        setEvents(saved.events || []);
        setSeal(saved.seal || null);
        if (saved.seal) {
          const current = await sealLedger(approvedOf(auditClaims(saved.claims || [], config, saved.decisions || {})));
          const broken = findBreak(saved.seal, current);
          if (broken) setTamper(broken);
        }
      }
      setReady(true);
    })();
  }, []);

  // Re-seal and save after every change made through the app.
  useEffect(() => {
    if (!ready || tamper) return;
    let cancelled = false;
    sealLedger(approvedOf(result)).then((s) => {
      if (cancelled) return;
      setSeal(s);
      saveState({ claims, decisions, events, seal: s });
    });
    return () => { cancelled = true; };
  }, [result, events, ready, tamper, claims, decisions]);

  const showVerdict = (ids, nextResult) => {
    setFreshIds(ids);
    const rows = nextResult.rows.filter((r) => ids.includes(r.tx.id));
    const caught = rows.filter((r) => r.status === 'disputed');
    if (ids.length === 1 && rows[0]) {
      const r = rows[0];
      setToast(r.status === 'disputed'
        ? { tone: 'bad', title: `${r.tx.id} sent to the vault`, body: r.flags[0].reason }
        : { tone: 'good', title: `${r.tx.id} approved`, body: `${formatINR(r.tx.amount)} added to ${r.tx.category}.` });
    } else if (ids.length) {
      setToast({ tone: caught.length ? 'bad' : 'good', title: `${ids.length} claims audited`, body: `${caught.length} sent to the vault, ${ids.length - caught.length} approved.` });
    }
  };

  const addClaims = (newClaims, how) => {
    const next = [...claims, ...newClaims];
    const nextResult = auditClaims(next, config, decisions);
    setClaims(next);
    for (const c of newClaims) {
      const r = nextResult.rows.find((x) => x.tx.id === c.id);
      log(r.status === 'disputed' ? 'flag' : 'ok', `${c.id} ${how}: ${r.status === 'disputed' ? `held, ${r.flags.map((f) => f.label.toLowerCase()).join(', ')}` : `approved ${formatINR(c.amount)} for ${c.category}`}`);
    }
    showVerdict(newClaims.map((c) => c.id), nextResult);
  };

  const sampleWithShots = () => Promise.all(trapDataset().map(async (c) => (c.screenshot ? { ...c, shotHash: await hashImage(c.screenshot), thumb: c.screenshot } : c)));

  // Live feed: the sample claims arrive one at a time, in filing order, the way
  // they would trickle in from committee WhatsApp groups. Each is audited on arrival.
  const playLive = async () => {
    if (live) { liveStop.current = true; return; }
    const queue = (await sampleWithShots()).sort(auditOrder);
    liveStop.current = false;
    setDecisions({}); setTamper(null); setClaims([]);
    log('info', `Live feed started: ${queue.length} claims arriving for ${config.festName}.`);
    let acc = [];
    for (let i = 0; i < queue.length && !liveStop.current; i++) {
      acc = [...acc, queue[i]];
      setClaims(acc);
      setLive({ done: i + 1, total: queue.length });
      const r = auditClaims(acc, config, {}).rows.find((x) => x.tx.id === queue[i].id);
      setFreshIds([queue[i].id]);
      log(r.status === 'disputed' ? 'flag' : 'ok', `${r.tx.id} arrived: ${r.status === 'disputed' ? `held, ${r.flags.map((f) => f.label.toLowerCase()).join(', ')}` : `approved ${formatINR(r.tx.amount)} for ${r.tx.category}`}`);
      setToast(r.status === 'disputed'
        ? { tone: 'bad', title: `${r.tx.id} held: ${r.flags[0].label}`, body: r.flags[0].reason }
        : { tone: 'good', title: `${r.tx.id} approved`, body: `${formatINR(r.tx.amount)} to ${r.tx.vendor}, ${r.tx.category}.` });
      await new Promise((res) => setTimeout(res, r.status === 'disputed' ? 1300 : 650));
    }
    setLive(null);
  };

  const pickFont = (f) => {
    setFont(f);
    document.documentElement.dataset.font = f;
    localStorage.setItem('zlr-font', f);
  };

  const loadTrap = async () => {
    const withShots = await sampleWithShots();
    setClaims([]);
    setDecisions({});
    setTamper(null);
    const nextResult = auditClaims(withShots, config, {});
    setClaims(withShots);
    log('info', `Loaded sample log for ${config.festName}: ${withShots.length} claims, ${nextResult.totals.flagged} held.`);
    showVerdict(withShots.map((c) => c.id), nextResult);
  };

  const submitClaim = async (form, file) => {
    const claim = { ...form, id: nextClaimId(claims), claimedAt: nowIST() };
    if (file) {
      claim.shotHash = await hashImage(file);
      claim.thumb = await thumbnail(file);
    }
    addClaims([claim], 'filed');
    return claim.id;
  };

  const importCsv = async (file) => {
    const text = await file.text();
    const used = [...claims];
    const { claims: parsed, errors } = parseClaimsCsv(text, () => {
      const id = nextClaimId(used);
      used.push({ id });
      return id;
    });
    const fresh = parsed.filter((p) => !claims.some((c) => c.id === p.id));
    if (fresh.length) addClaims(fresh, 'imported');
    if (errors.length) {
      setToast({ tone: 'bad', title: `${errors.length} row${errors.length > 1 ? 's' : ''} skipped`, body: errors.slice(0, 3).join(' ') });
      log('flag', `CSV import skipped ${errors.length} rows: ${errors.join(' ')}`);
    }
  };

  const decide = (id, action, note) => {
    const next = { ...decisions, [id]: { action, note, at: nowIST() } };
    const nextResult = auditClaims(claims, config, next);
    const r = nextResult.rows.find((x) => x.tx.id === id);
    setDecisions(next);
    if (action === 'reject') {
      log('info', `${id} rejected by reviewer. ${note || ''}`.trim());
      setToast({ tone: 'neutral', title: `${id} rejected`, body: 'It stays in the vault and out of the budget.' });
    } else if (r.status === 'overridden') {
      log('ok', `${id} approved by reviewer override: "${note}". ${formatINR(r.tx.amount)} added to ${r.tx.category}.`);
      setToast({ tone: 'good', title: `${id} approved by override`, body: `${formatINR(r.tx.amount)} added to ${r.tx.category}.` });
    } else {
      log('flag', `${id} override refused: ${r.flags.find((f) => f.hard)?.reason || 'still held'}`);
      setToast({ tone: 'bad', title: `${id} cannot be approved`, body: r.flags.find((f) => f.rule === 'BUDGET_BREACH')?.reason || r.flags.find((f) => f.hard)?.reason });
    }
  };

  const reopen = (id) => {
    const next = { ...decisions };
    delete next[id];
    setDecisions(next);
    log('info', `${id} decision undone, back under review.`);
  };

  const simulateTamper = async () => {
    const target = approvedOf(result).find((t) => t.id === 'TX-1005') || approvedOf(result)[0];
    if (!target) return setToast({ tone: 'neutral', title: 'Nothing to tamper with', body: 'Load the sample log first.' });
    saveState({ claims, decisions, events, seal });
    tamperWithStorage(target.id, 1000000);
    // Re-read storage as if the page had been reopened.
    const saved = loadState();
    setReady(false);
    setClaims(saved.claims);
    const current = await sealLedger(approvedOf(auditClaims(saved.claims, config, saved.decisions)));
    setTamper({ ...findBreak(saved.seal, current), demo: true });
    setReady(true);
  };

  const reseal = () => {
    log('flag', `Seal broken at ${tamper.id} (${tamper.kind} outside the app). Reviewer accepted the stored data and re-sealed.`);
    setTamper(null);
  };

  const undoTamper = () => {
    setClaims((cs) => cs.map((c) => (c.id === tamper.id ? { ...c, amount: c.amount - 1000000 } : c)));
    log('info', `Outside edit to ${tamper.id} reverted. Ledger matches its seal again.`);
    setTamper(null);
  };

  const reset = () => {
    liveStop.current = true;
    clearState();
    setClaims([]); setDecisions({}); setEvents([]); setSeal(null); setTamper(null); setFreshIds([]);
  };

  const selectedRow = selected ? result.rows.find((r) => r.tx.id === selected) : null;
  const vaultCount = result.rows.filter((r) => r.status === 'disputed' || r.status === 'rejected').length;
  const empty = claims.length === 0;

  const navigate = (id) => {
    if (['claims', 'vault', 'trail', 'rules'].includes(id)) {
      setTab(id);
      document.getElementById('workspace')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const heroActions = (
    <>
      <button className={`btn live ${live ? 'on' : ''}`} onClick={playLive}><span className="live-dot" />{live ? `Stop live feed (${live.done}/${live.total})` : 'Play live feed'}</button>
      <button className="btn dark" disabled={!!live} onClick={loadTrap}>Load sample log</button>
      <button className="btn" onClick={() => fileInput.current.click()}>Import CSV</button>
      <input ref={fileInput} type="file" accept=".csv,text/csv" hidden onChange={(e) => { if (e.target.files[0]) importCsv(e.target.files[0]); e.target.value = ''; }} />
      <button className="btn" disabled={empty} onClick={() => download(`audit-report-${config.today}.csv`, auditReportCsv(result))}>Export report</button>
    </>
  );

  return (
    <>
      {!introDone && <Intro onDone={() => setIntroDone(true)} />}
      <div className={`app ${introDone ? 'ready' : ''}`}>
        <TopNav sealHead={seal?.head} tamper={tamper} vaultCount={vaultCount} onNavigate={navigate} />
        {tamper && <TamperBanner tamper={tamper} onReseal={reseal} onUndo={tamper.demo ? undoTamper : null} />}

        <Hero result={result} config={config} started={introDone} actions={heroActions} onSelect={setSelected} />

        <section className="board" id="radar">
          <Radar rows={result.rows} categories={config.categories} onSelect={setSelected} fresh={freshIds} />
          <CategoryBudgets categories={result.categories} />
          <AlertFeed rows={result.rows} onSelect={setSelected} fresh={freshIds} empty={empty} onLoad={loadTrap} />
        </section>

        <section className="work" id="workspace">
          <ClaimForm config={config} claims={claims} onSubmit={submitClaim} />
          <div className="panel glass tabs-panel">
            <div className="tabs-bar">
              <nav className="tabs" role="tablist">
                {[
                  ['claims', 'All claims', claims.length],
                  ['vault', 'Disputed / Review vault', vaultCount],
                  ['trail', 'Audit trail', null],
                  ['rules', 'Rules', null],
                ].map(([id, label, n]) => (
                  <button key={id} role="tab" aria-selected={tab === id} className={`tab ${tab === id ? 'on' : ''} ${id === 'vault' && vaultCount ? 'alert' : ''}`} onClick={() => setTab(id)}>
                    {label}{n !== null && <span className="tab-count">{n}</span>}
                  </button>
                ))}
              </nav>
              <div className="tabs-tools">
                <a className="btn small ghost" href="samples/claims-template.csv" download>CSV template</a>
                <button className="btn small ghost" disabled={empty || !!tamper} onClick={simulateTamper}>Test tamper seal</button>
                <button className="btn small ghost" disabled={empty} onClick={reset}>Clear all</button>
              </div>
            </div>
            {tab === 'claims' && <ClaimsTable rows={result.rows} onSelect={setSelected} fresh={freshIds} />}
            {tab === 'vault' && <Vault rows={result.rows} onSelect={setSelected} onDecide={decide} onReopen={reopen} />}
            {tab === 'trail' && <AuditTrail events={events} seal={seal} tamper={tamper} />}
            {tab === 'rules' && <Rulebook config={config} claims={claims} decisions={decisions} ruleCounts={result.ruleCounts} />}
          </div>
        </section>

        <footer className="foot">
          <span>Zero Leak Budget Audit Radar</span>
          <span>Built for Samagra 2026, Prompt &amp; Build Round 2. Department of Computer Science, Christ University.</span>
          <label className="font-switch">Typeface
            <select value={font} onChange={(e) => pickFont(e.target.value)}>
              <option value="archivo">Archivo</option>
              <option value="geist">Geist</option>
              <option value="serif">Instrument Serif + Inter Tight</option>
              <option value="manrope">Manrope</option>
            </select>
          </label>
        </footer>
      </div>

      {selectedRow && <ClaimDetail row={selectedRow} rows={result.rows} onClose={() => setSelected(null)} onDecide={decide} onReopen={reopen} onSelect={setSelected} />}
      {toast && <Toast {...toast} onDone={() => setToast(null)} />}
    </>
  );
}

async function thumbnail(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const w = 160, h = Math.round((img.height / img.width) * w);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.getContext('2d').drawImage(img, 0, 0, w, h);
    return c.toDataURL('image/jpeg', 0.7);
  } finally {
    URL.revokeObjectURL(url);
  }
}
