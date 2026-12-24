import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, useReducedMotion } from 'motion/react';
import * as m from 'motion/react-m';
import { setLogosOff } from '../festive/calendar.js';
import { api } from '../api.js';
import { MARK } from '../Brand.jsx';
import { readSavedProducts, useMarket } from '../components.jsx';
import { useAuth, useCart } from '../contexts.jsx';
import { imageUrl } from '../data.js';
import { dayInKigali, startOfDay } from '../festive/calendar.js';
import Fireworks from '../festive/Fireworks.jsx';
import { useStill } from '../festive/still.js';
import { unansweredOrder } from '../guide.js';
import { install, useInstall } from '../install.js';
import { greetingFor, noteSaved, ownNews, savedFacts } from './news.js';
import PopupCard from './PopupCard.jsx';
import { beginVisit, choose, drop, occupied, popup, quietPage, remember, rested, take } from './rules.js';

// A pop-up opens only when its picture is here, also on a slow connection.
const arrived = new Map();
function pictureReady(item) {
  const from = item.photo ? imageUrl(item.photo, 760) : `/graphics/${item.picture || 'gift'}.webp`;
  if (!arrived.has(from)) {
    arrived.set(from, false);
    const image = new Image();
    image.onload = image.onerror = () => arrived.set(from, true);
    image.src = from;
  }
  return arrived.get(from);
}
const small = () => matchMedia('(max-width: 760px)').matches;
// Written by an administrator: the parts have the names of the form there.
export const fromAdmin = item => ({ ...item, id: `own-${item._id}`, own: item._id, button: item.buttonLabel, photo: item.image?.url || '', countdown: item.countdownTo ? Date.parse(item.countdownTo) : 0, weight: 60 });

// A window with the page dimmed behind it. The browser keeps the keyboard inside until it is closed.
function Window({ label, onClose, children }) {
  const box = useRef(null), back = useRef(document.activeElement);
  useEffect(() => { const dialog = box.current, before = back.current; dialog.showModal(); return () => { dialog.close(); before?.focus?.({ preventScroll: true }); }; }, []);
  return <m.dialog ref={box} className="pop-window" aria-label={label} data-lenis-prevent onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === box.current) onClose(); }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.18 } }} transition={{ duration: 0.25 }}>{children}</m.dialog>;
}
function Corner({ label, onClose, children }) {
  useEffect(() => { const key = event => { if (event.key === 'Escape') onClose(); }; document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key); });
  return <m.section className="pop-corner" role="dialog" aria-label={label} initial={{ opacity: 0, y: 70 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 30 }} exit={{ opacity: 0, y: 40, transition: { duration: 0.16 } }}>{children}</m.section>;
}

// Midnight on 31 December, for whoever has the page open: fireworks over the whole window that write the year and draw the house of the logo.
function Midnight({ year, onEnd }) {
  useEffect(() => {
    const end = setTimeout(onEnd, 15e3), key = event => { if (event.key === 'Escape') onEnd(); };
    document.addEventListener('keydown', key);
    return () => { clearTimeout(end); document.removeEventListener('keydown', key); };
  }, []);
  return <m.div className="midnight" role="status" onClick={onEnd} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
    <Fireworks area={[0.1, 0.9, 0.14, 0.5]} size={0.26} pace={0.45} plan={({ words, drawing }) => [[0.3, 0.3, 0.3, 0.2], [0.8, 0.72, 0.26, 0.22], [1.7, 0.5, 0.36, 0.34, words(String(year))], [4.4, 0.24, 0.3, 0.2, 'star'], [4.8, 0.78, 0.32, 0.2, 'ring'], [6, 0.5, 0.36, 0.24, drawing(MARK)]]}/>
    <p><b>{year}</b>Umwaka mushya muhire</p><small>Tap to close</small>
  </m.div>;
}

export default function Popups() {
  const { pathname } = useLocation();
  const { user, store, loading } = useAuth();
  const { count, subtotal } = useCart();
  const market = useMarket();
  const installable = useInstall();
  const calm = useReducedMotion();
  const [still] = useStill();
  const [item, setItem] = useState(null);
  const [party, setParty] = useState(0);
  const [site, setSite] = useState({ items: [], off: [] });
  const [mayAsk, setMayAsk] = useState(false);
  const [visit] = useState(() => beginVisit());
  const page = useRef({ since: Date.now(), half: false });
  const now = useRef({});
  now.current = { pathname, user, store, loading, count, subtotal, market, installable, site, mayAsk, item, party };

  useEffect(() => { api('/popups').then(data => { setLogosOff(data.logosOff); setSite({ items: (data.items || []).map(fromAdmin), off: data.off || [] }); }).catch(() => {}); }, []);
  useEffect(() => { if (user?.role === 'seller' && store && !store.verified) api('/seller/verification').then(({ verified, request }) => setMayAsk(!verified && !request)).catch(() => {}); }, [user, store]);
  // Products saved before this page knew their price are noted now, so later news compares with something real.
  useEffect(() => { if (market.items.length) noteSaved(market.items.filter(product => readSavedProducts().includes(String(product.id))), false); }, [market.items]);

  const tell = (own, what) => own && api(`/popups/${own}/${what}`, { method: 'POST', keepalive: true }).catch(() => {});
  const open = next => { take('news'); setItem(next); if (!next.trial) { remember(next.id, 'shown'); tell(next.own, 'shown'); if (next.product) noteSaved([next.product]); } };
  const finish = how => { const last = now.current.item; if (!last) return; drop('news'); setItem(null); if (!last.trial) { remember(last.id, how); tell(last.own, how); } };
  const use = () => { const { action } = now.current.item; finish('used'); if (action === 'install') install(); };

  const look = (leaving = false) => {
    const { pathname: path, user: person, loading: busy, item: showing, party: on, market: known, site: { items, off }, ...rest } = now.current;
    if (busy || showing || on || popup.open || quietPage(path) || document.visibilityState !== 'visible' || occupied() || !rested()) return;
    const news = ownNews({ ...rest, ...visit, user: person, market: known.items, off, saved: readSavedProducts(), facts: savedFacts(), waiting: Boolean(unansweredOrder()), phone: small() });
    const next = choose([...items, ...news], { path, user: person, leaving, half: page.current.half, seconds: (Date.now() - page.current.since) / 1000 });
    if (next && pictureReady(next)) open(next);
    // The one for leaving has to be ready before it is needed.
    if (!leaving && !small()) news.filter(one => one.moment === 'leaving').forEach(pictureReady);
  };
  useEffect(() => { page.current = { since: Date.now(), half: false }; }, [pathname]);
  useEffect(() => {
    const every = setInterval(() => look(), 1000);
    const scrolled = () => { if (scrollY > 200 && scrollY + innerHeight > document.documentElement.scrollHeight * 0.55) page.current.half = true; };
    const left = event => { if (!event.relatedTarget && event.clientY <= 0 && matchMedia('(hover: hover)').matches) look(true); };
    // "Try it" on the admin page shows a pop-up without any of the rules.
    const trial = event => { drop('news'); open({ ...event.detail, trial: true }); };
    addEventListener('scroll', scrolled, { passive: true });
    document.addEventListener('mouseout', left);
    addEventListener('bere-try-popup', trial);
    return () => { clearInterval(every); removeEventListener('scroll', scrolled); document.removeEventListener('mouseout', left); removeEventListener('bere-try-popup', trial); };
  }, []);
  // On the last day of the year, wait for midnight in Kigali.
  useEffect(() => {
    if (!greetingFor()?.countdown || calm || still || site.off.includes('greeting')) return undefined;
    const wait = setTimeout(() => {
      if (document.visibilityState !== 'visible' || quietPage(now.current.pathname) || occupied() && !now.current.item) return;
      if (now.current.item) finish('closed');
      setParty(new Date(Date.now() + 36e5 * 3).getUTCFullYear());
    }, startOfDay(dayInKigali() + 1) - Date.now());
    return () => clearTimeout(wait);
  }, [calm, still, site]);
  useEffect(() => { if (item && !item.trial && quietPage(pathname)) finish('closed'); }, [pathname]);

  const Frame = item?.form === 'window' ? Window : Corner;
  return <AnimatePresence>
    {party > 0 && <Midnight key="midnight" year={party} onEnd={() => setParty(0)}/>}
    {item && <Frame key={item.id} label={`${item.title} ${item.accent || ''}`} onClose={() => finish('closed')}><PopupCard item={item} onUse={use} onClose={() => finish('closed')}/></Frame>}
  </AnimatePresence>;
}
