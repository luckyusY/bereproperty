import React, { useEffect, useState } from 'react';

// Counts down to one moment. When it arrives, whatever is given as "after" takes its place.
export function useTimeLeft(to) {
  const [left, setLeft] = useState(() => to - Date.now());
  useEffect(() => {
    if (to - Date.now() <= 0) { setLeft(0); return undefined; }
    let wait;
    const tick = () => { const rest = to - Date.now(); setLeft(Math.max(0, rest)); if (rest > 0) wait = setTimeout(tick, rest % 1000 || 1000); };
    tick();
    return () => clearTimeout(wait);
  }, [to]);
  return left;
}
export default function Countdown({ to, label, after = null }) {
  const left = useTimeLeft(to);
  if (left <= 0) return after;
  const seconds = Math.ceil(left / 1000);
  const days = Math.floor(seconds / 86400), hours = Math.floor(seconds / 3600) % 24, minutes = Math.floor(seconds / 60) % 60;
  const two = number => String(number).padStart(2, '0');
  const parts = [[days, days === 1 ? 'day' : 'days'], [two(hours), 'hours'], [two(minutes), 'min'], [two(seconds % 60), 'sec']].slice(days ? 0 : 1);
  return <div className="countdown"><span className="countdown-label">{label}</span>
    <span role="timer" aria-label={`${days} days, ${hours} hours and ${minutes} minutes`}>{parts.map(([number, unit]) => <span key={unit} aria-hidden="true"><b>{number}</b><small>{unit}</small></span>)}</span>
  </div>;
}
