export default function AuditTrail({ events, seal, tamper }) {
  return (
    <div className="trail">
      <div className={`seal-box ${tamper ? 'broken' : ''}`}>
        <div>
          <strong>{tamper ? 'Seal broken' : 'Ledger seal'}</strong>
          <p>Each approved claim is hashed with SHA-256 together with the hash before it. Changing any saved amount, date or vendor breaks every hash after it.</p>
        </div>
        <code className="mono">{seal?.head || 'No approved claims yet'}</code>
        <span className="muted">{seal ? `${seal.entries.length} approved entries chained` : ''}</span>
      </div>
      {events.length === 0 ? (
        <div className="empty"><p>Nothing has happened yet. Every claim, verdict and reviewer decision will be logged here.</p></div>
      ) : (
        <ol className="events">
          {events.map((e, i) => (
            <li key={i} className={e.kind}>
              <time className="mono">{e.at.replace('T', ' ')}</time>
              <span>{e.text}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
