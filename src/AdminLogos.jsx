import React, { useEffect, useState } from 'react';
import { Moon } from 'lucide-react';
import { api } from './api.js';
import { Logo } from './Brand.jsx';
import { LoadFailed, Loading } from './components.jsx';
import { dayInKigali, occasionOn, occasions, setLogosOff, spansOf, startOfDay } from './festive/calendar.js';

const DAY = 864e5;
const say = (day, year = false) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', ...(year ? { year: 'numeric' } : {}), timeZone: 'UTC' }).format(new Date(day * DAY));
const yearOf = day => new Date(day * DAY).getUTCFullYear();
// The next time each logo is worn, today included. A day that a more important one takes is passed over.
const worn = (occasion, first, last) => { for (let day = first; day <= last; day += 1) if (occasionOn(startOfDay(day), [])?.key === occasion.key) return true; return false; };
const nextOf = (occasion, today) => [-1, 0, 1].flatMap(add => spansOf(occasion, yearOf(today) + add)).find(([first, last]) => last >= today && worn(occasion, first, last));
const spanText = ([first, last]) => first === last ? say(first, true) : `${say(first, yearOf(first) !== yearOf(last))} to ${say(last, true)}`;

export default function AdminLogos({ notify }) {
  const [off, setOff] = useState(null), [failed, setFailed] = useState(false), [busy, setBusy] = useState('');
  const load = () => { setFailed(false); return api('/admin/logos').then(data => setOff(data.off || [])).catch(() => setFailed(true)); };
  useEffect(() => { load(); }, []);
  async function flip(occasion) {
    const next = off.includes(occasion.key) ? off.filter(key => key !== occasion.key) : [...off, occasion.key];
    setBusy(occasion.key);
    try { const saved = await api('/admin/logos', { method: 'PUT', body: JSON.stringify({ off: next }) }); setOff(saved.off); setLogosOff(saved.off); notify(saved.off.includes(occasion.key) ? `${occasion.name} is off. The normal logo stays on those days.` : `${occasion.name} is on.`); }
    catch (error) { notify('', error.message); } finally { setBusy(''); }
  }
  if (failed) return <LoadFailed onRetry={load}/>;
  if (!off) return <Loading label="Loading logos"/>;
  const today = dayInKigali(), now = occasionOn(Date.now(), off);
  const list = occasions.map(occasion => ({ occasion, next: nextOf(occasion, today) })).sort((a, b) => (a.next?.[0] ?? 1e9) - (b.next?.[0] ?? 1e9));
  return <>
    <p className="banner-note">The logo and the website name dress up by themselves on these days, and change back after. The greeting stands at the top of the website on computers.</p>
    <ul className="logo-days">{list.map(({ occasion, next }) => { const on = !off.includes(occasion.key); return <li key={occasion.key} className={on ? '' : 'is-off'}>
      <div className="logo-day-art" data-season={occasion.id}><span className="brand"><Logo occasion={occasion.id}/></span></div>
      <div className="logo-day-words"><h2>{occasion.name}</h2><p>{next ? spanText(next) : 'No date yet for this year'}{occasion.many && ', then the last Saturday of every month'}</p>
        <small>{now?.key === occasion.key ? <b>On the website now</b> : <>Greeting: {occasion.hello}</>}</small>{occasion.moon && <small><Moon size={14} aria-hidden="true"/> Follows the moon. Check the day when it is announced.</small>}</div>
      <button type="button" className="admin-switch" role="switch" aria-checked={on} aria-label={`${occasion.name} logo`} disabled={busy === occasion.key} onClick={() => flip(occasion)}><i/>{on ? 'On' : 'Off'}</button>
    </li>; })}</ul>
  </>;
}
