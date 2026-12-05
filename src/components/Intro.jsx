import { useEffect, useState } from 'react';

// Opening sequence: the jumbled clue decodes itself over a fluted-glass
// backdrop and a rim-lit radar, then the whole scene lifts away to reveal
// the dashboard. Click, Enter or Escape skips it.

const CLUE = ['OREZ', 'KAEL', 'TEGDUB', 'TIDUA', 'RADAR'];
const TITLE = CLUE.map((w) => [...w].reverse().join(''));

export default function Intro({ onDone }) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [solved, setSolved] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (reduce) { onDone(); return; }
    document.body.style.overflow = 'hidden';
    const timers = [
      ...CLUE.map((_, i) => setTimeout(() => setSolved(i + 1), 1300 + i * 260)),
      setTimeout(() => setLeaving(true), 3900),
      setTimeout(onDone, 4700),
    ];
    const skip = (e) => {
      if (e.type === 'keydown' && !['Enter', 'Escape', ' '].includes(e.key)) return;
      setLeaving(true);
      setTimeout(onDone, 500);
    };
    window.addEventListener('keydown', skip);
    return () => { timers.forEach(clearTimeout); window.removeEventListener('keydown', skip); document.body.style.overflow = ''; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={`intro ${leaving ? 'leaving' : ''}`} onClick={() => { setLeaving(true); setTimeout(onDone, 500); }} aria-hidden="true">
      <div className="intro-flutes" />
      <div className="intro-orb">
        <div className="intro-orb-sweep" />
        <div className="intro-orb-ring r1" />
        <div className="intro-orb-ring r2" />
        <span className="intro-blip b1" />
        <span className="intro-blip b2" />
        <span className="intro-blip b3" />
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
