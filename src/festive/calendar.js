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

const around = (find, before = 0, after = 0) => year => [find(year) - before, find(year) + after];
// Umuganda is on the last Saturday of every month, so it has twelve days in a year.
const everyMonth = find => year => Array.from({ length: 12 }, (_, month) => [find(year, month + 1), find(year, month + 1)]);

// The first one that fits wins, so the order is the order of importance. "hello" is the greeting at the top of the website.
export const occasions = [
  { id: 'memorial', name: 'Week of remembrance (Kwibuka)', hello: 'We remember', quiet: true, days: same(4, 7, 13) },
  { id: 'christmas', name: 'Christmas', hello: 'Merry Christmas', days: same(12, 1, 26) },
  { id: 'newyear', name: 'New Year', hello: 'Happy New Year', days: year => [on(year, 12, 27), on(year + 1, 1, 7)] },
  { id: 'heroes', name: 'Heroes’ Day', hello: 'Happy Heroes’ Day', days: same(2, 1) },
  { id: 'valentine', name: 'Valentine’s Day', hello: 'Happy Valentine’s Day', days: same(2, 12, 14) },
  { id: 'women', name: 'Women’s Day', hello: 'Happy Women’s Day', days: same(3, 8) },
  { id: 'eid', key: 'eid-fitr', name: 'Eid al-Fitr', hello: 'Eid Mubarak', moon: true, days: listed({ 2027: [[3, 9], [3, 11]] }) },
  { id: 'eid', key: 'eid-adha', name: 'Eid al-Adha', hello: 'Eid Mubarak', moon: true, days: listed({ 2027: [[5, 16], [5, 17]] }) },
  { id: 'easter', name: 'Easter', hello: 'Happy Easter', days: around(easter, 2, 1) },
  { id: 'labour', name: 'Labour Day', hello: 'Happy Labour Day', days: same(5, 1) },
  { id: 'mothers', name: 'Mother’s Day', hello: 'Happy Mother’s Day', days: around(year => nth(2, 0, year, 5)) },
  { id: 'africa', name: 'Africa Day', hello: 'Happy Africa Day', days: same(5, 25) },
  { id: 'environment', name: 'World Environment Day', hello: 'World Environment Day', days: same(6, 5) },
  { id: 'fathers', name: 'Father’s Day', hello: 'Happy Father’s Day', days: around(year => nth(3, 0, year, 6)) },
  { id: 'independence', name: 'Independence Day', hello: 'Happy Independence Day', days: same(7, 1) },
  { id: 'liberation', name: 'Liberation Day', hello: 'Happy Liberation Day', days: same(7, 4) },
  { id: 'umuganura', name: 'Umuganura', hello: 'Happy Umuganura', days: around(year => nth(1, 5, year, 8)) },
  { id: 'gorilla', name: 'World Gorilla Day', hello: 'World Gorilla Day', days: same(9, 24) },
  { id: 'habitat', name: 'World Habitat Day', hello: 'World Habitat Day', days: around(year => nth(1, 1, year, 10)) },
  { id: 'teachers', name: 'World Teachers’ Day', hello: 'Thank you, teachers', days: same(10, 5) },
  { id: 'umuganda', name: 'Umuganda', hello: 'Umuganda is today', many: true, days: everyMonth(lastSaturday) },
  { id: 'football', name: 'Football in East Africa', hello: 'Enjoy the football', days: listed({ 2027: [[6, 19], [7, 17]] }) },
].map(occasion => ({ key: occasion.id, ...occasion }));
// All its days in a year, as [first, last] pairs.
export const spansOf = (occasion, year) => { const days = occasion.days(year); return !days ? [] : occasion.many ? days : [days]; };

// The owner can switch a logo off. The list comes with the pop-ups, and is kept here so the next visit starts right.
const OFF = 'bereproperty-logos-off';
export const logosOff = () => { try { return JSON.parse(localStorage.getItem(OFF)) || []; } catch { return []; } };
export function setLogosOff(list) {
  if (!Array.isArray(list) || JSON.stringify(list) === JSON.stringify(logosOff())) return;
  try { localStorage.setItem(OFF, JSON.stringify(list)); } catch {}
  window.dispatchEvent(new Event('bere-logos'));
}
export const dayInKigali = (now = Date.now()) => Math.floor((now + KIGALI) / DAY);
export const startOfDay = day => day * DAY - KIGALI;
export function occasionOn(now = Date.now(), off = logosOff()) {
  const day = dayInKigali(now), year = new Date(day * DAY).getUTCFullYear();
  return occasions.find(occasion => !off.includes(occasion.key) && [year - 1, year].some(start => spansOf(occasion, start).some(([first, last]) => day >= first && day <= last))) || null;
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
    window.addEventListener('bere-logos', look);
    return () => { clearTimeout(wait); document.removeEventListener('visibilitychange', look); window.removeEventListener('bere-logos', look); };
  }, []);
  return occasion;
}
export { easter, lastSaturday, listed, nth, on, same };
