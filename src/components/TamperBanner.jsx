const KIND = {
  changed: 'was edited after it was approved',
  removed: 'was deleted after it was approved',
  added: 'was added without going through the audit',
};

export default function TamperBanner({ tamper, onReseal, onUndo }) {
  return (
    <div className="tamper" role="alert">
      <div>
        <strong>The saved ledger no longer matches its seal.</strong>
        <span>
          {tamper.id} {KIND[tamper.kind] || 'changed'}, outside this app.
          {tamper.demo && ' (Test edit: ₹10,000 was added to its amount directly in browser storage.)'}
        </span>
      </div>
      <div className="tamper-actions">
        {onUndo && <button className="btn" onClick={onUndo}>Undo the edit</button>}
        <button className="btn danger" onClick={onReseal}>Accept and re-seal</button>
      </div>
    </div>
  );
}
