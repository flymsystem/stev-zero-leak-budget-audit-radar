import { useEffect, useState } from 'react';

// Opening sequence, built in CSS 3D. A radar floor tilts up out of the dark
// and slowly orbits; red beams rise where fraud is found while the jumbled
// clue decodes itself. Then the camera swoops into the radar and the
// dashboard rises into place. Click, Enter, Space or Escape skips it.

const CLUE = ['OREZ', 'KAEL', 'TEGDUB', 'TIDUA', 'RADAR'];
const TITLE = CLUE.map((w) => [...w].reverse().join(''));

// Fraud beams on the floor: [angle in degrees, distance from centre 0-1, delay ms]
const BEAMS = [[32, 0.42, 1250], [118, 0.64, 1650], [205, 0.3, 2050], [286, 0.55, 2400], [338, 0.78, 2750]];
// Approved claims: small blue points on the outer rings
const DOTS = Array.from({ length: 22 }, (_, i) => [(i * 137.5) % 360, 0.55 + ((i * 7) % 5) * 0.09]);

const pos = (deg, r) => ({
  left: `${50 + 50 * r * Math.sin((deg * Math.PI) / 180)}%`,
  top: `${50 - 50 * r * Math.cos((deg * Math.PI) / 180)}%`,
});

export default function Intro({ onDone }) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [solved, setSolved] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (reduce) { onDone(); return; }
    document.body.style.overflow = 'hidden';
    const timers = [
      ...CLUE.map((_, i) => setTimeout(() => setSolved(i + 1), 1500 + i * 260)),
      setTimeout(() => setLeaving(true), 4300),
      setTimeout(onDone, 5300),
    ];
    const skip = (e) => {
      if (e.type === 'keydown' && !['Enter', 'Escape', ' '].includes(e.key)) return;
      setLeaving(true);
      setTimeout(onDone, 600);
    };
    window.addEventListener('keydown', skip);
    return () => { timers.forEach(clearTimeout); window.removeEventListener('keydown', skip); document.body.style.overflow = ''; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={`intro ${leaving ? 'leaving' : ''}`} onClick={() => { setLeaving(true); setTimeout(onDone, 600); }} aria-hidden="true">
      <div className="intro-flutes" />

      <div className="intro-stage">
        <div className="floor-tilt">
          <div className="floor">
            <svg viewBox="0 0 200 200" className="floor-grid">
              {[96, 74, 52, 30].map((r) => <circle key={r} cx="100" cy="100" r={r} />)}
              {[0, 60, 120, 180, 240, 300].map((a) => (
                <line key={a} x1="100" y1="100" x2={100 + 96 * Math.sin((a * Math.PI) / 180)} y2={100 - 96 * Math.cos((a * Math.PI) / 180)} />
              ))}
            </svg>
            <div className="floor-sweep" />
            {DOTS.map(([a, r], i) => <span key={i} className="floor-dot" style={pos(a, r)} />)}
            {BEAMS.map(([a, r, d], i) => (
              <span key={i} className="beam" style={{ ...pos(a, r), '--d': `${d}ms` }}>
                <i className="beam-base" />
                <i className="beam-plane" />
                <i className="beam-plane cross" />
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="intro-copy">
        <p className="intro-kicker">Samagra 2026, Prompt &amp; Build, Round 2</p>
        <h1 className="intro-title">
          {CLUE.map((word, i) => (
            <span key={word} className={`iw ${i < solved ? 'solved' : ''}`}>
              {[...(i < solved ? TITLE[i] : word)].map((ch, j) => (
                <span key={`${i < solved}-${j}`} className="ich" style={{ animationDelay: `${(i < solved ? 0 : 450 + i * 110) + j * 40}ms` }}>{ch}</span>
              ))}
            </span>
          ))}
        </h1>
        <p className={`intro-line ${solved === CLUE.length ? 'show' : ''}`}>Every claim checked before a single rupee moves.</p>
      </div>

      <span className="intro-skip">Click or press Enter to skip</span>
    </div>
  );
}
