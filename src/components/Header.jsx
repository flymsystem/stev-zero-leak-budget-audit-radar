import { useEffect, useState } from 'react';

// The decoded topic. Each word of the clue was written backwards.
const CLUE = ['OREZ', 'KAEL', 'TEGDUB', 'TIDUA', 'RADAR'];
const TITLE = CLUE.map((w) => [...w].reverse().join(''));

function DecodedTitle() {
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [solved, setSolved] = useState(reduce ? CLUE.length : 0);

  useEffect(() => {
    if (reduce) return;
    const timers = CLUE.map((_, i) => setTimeout(() => setSolved(i + 1), 700 + i * 320));
    return () => timers.forEach(clearTimeout);
  }, [reduce]);

  return (
    <h1 className="title" aria-label={TITLE.join(' ')}>
      {CLUE.map((word, i) => (
        <span key={word} className={`word ${i < solved ? 'solved' : ''}`} aria-hidden="true">
          {[...(i < solved ? TITLE[i] : word)].map((ch, j) => (
            <span key={`${i < solved}-${j}`} className="ch" style={{ animationDelay: `${j * 35}ms` }}>{ch}</span>
          ))}
        </span>
      ))}
    </h1>
  );
}

export default function Header({ sealHead, tamper }) {
  return (
    <header className="header">
      <div className="logos">
        <img src="logos/samagra.png" alt="Samagra" className="logo samagra" />
        <img src="logos/christ.png" alt="Christ University" className="logo christ" />
      </div>
      <div className="title-block">
        <DecodedTitle />
        <p className="clue">
          Clue <span className="mono">{CLUE.join(' ')}</span>, each word read backwards.
          Expense audit for the Samagra 2026 fest treasury.
        </p>
      </div>
      <div className={`seal ${tamper ? 'broken' : sealHead ? 'ok' : ''}`} title={sealHead ? `SHA-256 head ${sealHead}` : 'No approved claims yet'}>
        <span className="seal-dot" />
        <div>
          <strong>{tamper ? 'Ledger tampered' : sealHead ? 'Ledger sealed' : 'Ledger empty'}</strong>
          <span className="mono">{sealHead ? `${sealHead.slice(0, 8)}…${sealHead.slice(-4)}` : 'SHA-256 chain'}</span>
        </div>
      </div>
    </header>
  );
}
