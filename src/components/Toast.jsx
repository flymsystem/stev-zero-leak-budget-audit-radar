import { useEffect } from 'react';

export default function Toast({ tone, title, body, onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 5200);
    return () => clearTimeout(t);
  }, [title, body]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={`toast ${tone}`} role="status" aria-live="polite">
      <strong>{title}</strong>
      {body && <span>{body}</span>}
    </div>
  );
}
