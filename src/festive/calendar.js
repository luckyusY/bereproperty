import { useEffect, useState } from 'react';

// Which special day it is, on Kigali's calendar. The logo, the browser tab, the lights and the greetings all ask this one file.
const DAY = 864e5, KIGALI = 2 * 36e5;
const on = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const weekday = day => (day + 4) % 7; // 0 is Sunday: day 0, 1 January 1970, was a Thursday.
const nth = (count, wanted, year, month) => { const first = on(year, month, 1); return first + (wanted - weekday(first) + 7) % 7 + (count - 1) * 7; };
const lastSaturday = (year, month) => { const last = on(year, month + 1, 0); return last - (weekday(last) + 1) % 7; };
// Easter Sunday, by the usual rule of the Western churches.
function easter(year) {
  const whole = Math.floor, a = year % 19, b = whole(year / 100), c = year % 100;
  const h = (19 * a + b - whole(b / 4) - whole((b - whole((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * whole(c / 4) - h - c % 4) % 7;
  const n = h + l - 7 * whole((a + 11 * h + 22 * l) / 451) + 114;
  return on(year, whole(n / 31), n % 31 + 1);
}
const same = (month, first, last = first) => year => [on(year, month, first), on(year, month, last)];
// Days that follow the moon, or are set one year at a time, are only shown in the years written here.
const listed = years => year => years[year] ? years[year].map(([month, day]) => on(year, month, day)) : null;

// The first one that fits wins, so the order is the order of importance.
export const occasions = [
  { id: 'christmas', name: 'Christmas', days: same(12, 1, 26) },
  { id: 'newyear', name: 'New Year', days: year => [on(year, 12, 27), on(year + 1, 1, 7)] },
];
export const dayInKigali = (now = Date.now()) => Math.floor((now + KIGALI) / DAY);
export const startOfDay = day => day * DAY - KIGALI;
export function daysOf(occasion, year) { return occasion.days(year); }
export function occasionOn(now = Date.now()) {
  const day = dayInKigali(now), year = new Date(day * DAY).getUTCFullYear();
  return occasions.find(occasion => [year - 1, year].some(start => { const days = occasion.days(start); return days && day >= days[0] && day <= days[1]; })) || null;
}
// The string of lights hangs from 1 December to 7 January.
export const lightsOn = occasion => ['christmas', 'newyear'].includes(occasion?.id);

// Today's occasion. A page left open changes by itself at midnight in Kigali.
export function useOccasion() {
  const [occasion, setOccasion] = useState(() => occasionOn());
  useEffect(() => {
    let wait;
    const look = () => { setOccasion(occasionOn()); clearTimeout(wait); wait = setTimeout(look, startOfDay(dayInKigali() + 1) - Date.now() + 200); };
    look();
    document.addEventListener('visibilitychange', look);
    return () => { clearTimeout(wait); document.removeEventListener('visibilitychange', look); };
  }, []);
  return occasion;
}
export { easter, lastSaturday, listed, nth, on, same };
