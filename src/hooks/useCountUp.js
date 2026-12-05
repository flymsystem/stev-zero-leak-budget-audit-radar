import { useEffect, useRef, useState } from 'react';

// Tweens a paise value towards its target. The final frame is always the
// exact target, so the displayed amount never ends on a rounded figure.
export function useCountUp(target, { duration = 900, start = true } = {}) {
  const [value, setValue] = useState(start ? 0 : target);
  const from = useRef(0);

  useEffect(() => {
    if (!start) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { setValue(target); from.current = target; return; }
    const begin = from.current;
    const t0 = performance.now();
    let raf;
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 4);
      setValue(p === 1 ? target : Math.round(begin + (target - begin) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
      else from.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); from.current = target; };
  }, [target, duration, start]);

  return value;
}
