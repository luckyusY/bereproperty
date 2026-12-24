// The rule book for everything that opens by itself: the buying guide, the basket panel and the news pop-ups.
//  1. Only one is open at a time. Whoever is first holds the place, and the others wait or let it pass.
//  2. Nothing opens while someone is typing, has a menu open, is turning a product in 3D, or is signing in or sending an order.
//  3. News waits its turn: a pause after anything else, a longer pause between two pieces of news, and two in one visit at most.
//  4. A pop-up that was used does not come back. One that was closed twice does not come back either.
export const popup = { open: '', closedAt: 0, newsAt: 0 };
export const take = name => { popup.open = name; };
export const drop = name => { if (popup.open !== name) return; popup.open = ''; popup.closedAt = Date.now(); if (name === 'news') popup.newsAt = popup.closedAt; };

export const PAUSE = 12e3, BETWEEN = 90e3, PER_VISIT = 2;
const DAY = 864e5, KIGALI = 2 * 36e5;
export const dayOf = time => Math.floor((time + KIGALI) / DAY);

// Busy hands: never interrupt these.
export const occupied = () => Boolean(document.activeElement?.matches('input, textarea, select') || document.querySelector('[aria-expanded="true"], .view3d, .size-view, dialog[open]'));
export const quietPage = path => /^\/(checkout|sign-in|sign-up|reset-password|admin)/.test(path);

// What this device remembers. A visit ends when the tab is closed.
const KEY = 'bereproperty-popups', VISIT = 'bereproperty-visit';
const read = (store, key) => { try { return JSON.parse(store().getItem(key)) || null; } catch { return null; } };
const write = (store, key, value) => { try { store().setItem(key, JSON.stringify(value)); } catch {} };
const local = () => localStorage, session = () => sessionStorage;

export function beginVisit(now = Date.now()) {
  const memory = read(local, KEY) || { visits: 0, visitAt: 0, seen: {} };
  let visit = read(session, VISIT);
  if (!visit) {
    visit = { shown: [], before: memory.visitAt || 0 };
    write(session, VISIT, visit);
    write(local, KEY, { ...memory, visits: (memory.visits || 0) + 1, visitAt: now });
  }
  return { visits: (read(local, KEY) || memory).visits || 1, before: visit.before };
}
const recall = () => ({ memory: read(local, KEY) || { seen: {} }, visit: read(session, VISIT) || { shown: [] } });

// how: "shown", "used" or "closed".
export function remember(id, how, now = Date.now()) {
  const { memory, visit } = recall();
  const [shown = 0, , closed = 0, used = false] = memory.seen?.[id] || [];
  const next = how === 'shown' ? [shown + 1, now, closed, used] : how === 'closed' ? [shown, now, closed + 1, used] : [shown, now, closed, true];
  // Only the sixty newest are kept.
  const seen = Object.fromEntries([...Object.entries(memory.seen || {}).filter(([key]) => key !== id), [id, next]].slice(-60));
  write(local, KEY, { ...memory, seen });
  if (how === 'shown') write(session, VISIT, { ...visit, shown: [...visit.shown, id] });
}

// often: "once", "day" (once a day) or "visit" (once in each visit).
export function due({ id, often = 'once' }, { memory, visit } = recall(), now = Date.now()) {
  const [shown = 0, at = 0, closed = 0, used = false] = memory.seen?.[id] || [];
  if (used || closed >= 2 || visit.shown.includes(id)) return false;
  return !shown || often === 'visit' || (often === 'day' && dayOf(at) < dayOf(now));
}
// Greetings of the day do not count towards the two pieces of news.
export const roomForNews = ({ visit } = recall()) => visit.shown.filter(id => !id.startsWith('greeting')).length < PER_VISIT;
export const rested = (now = Date.now()) => now - popup.closedAt > PAUSE && now - popup.newsAt > BETWEEN;

// The first one, in order of importance, that is for this page, for this person, and still due.
export function choose(list, { path, user, leaving = false, half = false, seconds = 0 }, now = Date.now()) {
  const person = !user ? 'guests' : user.role === 'buyer' ? 'buyers' : 'sellers';
  const place = path === '/' ? 'home' : /^\/(products|shop|categories|stores|tenants|saved)/.test(path) ? 'products' : path === '/cart' ? 'basket' : 'other';
  const memory = recall(), room = roomForNews(memory);
  return [...list].sort((a, b) => (b.weight || 0) - (a.weight || 0)).find(item => {
    if (item.page && item.page !== 'all' && item.page !== place) return false;
    if (item.audience && item.audience !== 'all' && item.audience !== person) return false;
    const moment = item.moment || 'soon';
    if (moment === 'leaving' ? !leaving : moment === 'half' ? !half : seconds < (moment === 'later' ? 25 : item.after ?? 6)) return false;
    return (item.id.startsWith('greeting') || room) && due(item, memory, now);
  }) || null;
}
