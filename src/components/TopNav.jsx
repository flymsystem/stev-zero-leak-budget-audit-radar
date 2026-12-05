const LINKS = [
  ['overview', 'Overview'],
  ['radar', 'Radar'],
  ['claims', 'Claims'],
  ['vault', 'Vault'],
  ['trail', 'Audit trail'],
  ['rules', 'Rules'],
];

export default function TopNav({ sealHead, tamper, vaultCount, onNavigate }) {
  return (
    <nav className="topnav" aria-label="Main">
      <div className="brand">
        <img src="logos/samagra.png" alt="Samagra" className="logo samagra" />
        <img src="logos/christ.png" alt="Christ University" className="logo christ" />
        <span className="brand-title">Zero Leak Budget Audit Radar</span>
      </div>
      <ul className="navlinks">
        {LINKS.map(([id, label]) => (
          <li key={id}>
            <button onClick={() => onNavigate(id)}>
              {label}
              {id === 'vault' && vaultCount > 0 && <span className="nav-badge">{vaultCount}</span>}
            </button>
          </li>
        ))}
      </ul>
      <div className={`seal ${tamper ? 'broken' : sealHead ? 'ok' : ''}`} title={sealHead ? `SHA-256 head ${sealHead}` : 'No approved claims yet'}>
        <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
          <path d="M10 2 3.5 4.5v5c0 4 2.8 7.2 6.5 8.5 3.7-1.3 6.5-4.5 6.5-8.5v-5L10 2Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          {tamper
            ? <path d="M10 6.5v4.5M10 13.6v.1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            : <path d="m7 10 2.2 2.2L13.4 8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />}
        </svg>
        <div>
          <strong>{tamper ? 'Ledger tampered' : sealHead ? 'Ledger sealed' : 'Ledger empty'}</strong>
          <span className="mono">{sealHead ? `${sealHead.slice(0, 8)}…${sealHead.slice(-4)}` : 'SHA-256 chain'}</span>
        </div>
      </div>
    </nav>
  );
}
