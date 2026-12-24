import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, ShoppingBag, X } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { useCart } from './contexts.jsx';
import { CountBadge } from './motion.jsx';
import { showPlaceholder } from './components.jsx';
import { imageUrl, isLow, money } from './data.js';
import { BuyingSteps } from './Guide.jsx';
import { popup } from './guide.js';

const LAST_USED = 'bereproperty-basket-at';
const LAST_REMINDED = 'bereproperty-basket-reminded';
const MINUTE = 6e4;
const read = key => { try { return Number(localStorage.getItem(key)) || 0; } catch { return 0; } };
const stamp = key => { try { localStorage.setItem(key, Date.now()); } catch {} };
const photoOf = product => product.image || (typeof product.images?.[0] === 'string' ? product.images[0] : product.images?.[0]?.url);
// The smallest copy of this photo the page already has, so nothing waits for a download.
const readyCopy = photo => [...document.images].filter(image => photo && image.complete && image.naturalWidth && image.src.endsWith(photo.split('/').pop())).sort((a, b) => a.naturalWidth - b.naturalWidth)[0]?.src || imageUrl(photo, 160);
const countOf = count => `${count} ${count === 1 ? 'item' : 'items'}`;

// An agaseke, the lidded basket woven in Rwanda. The lid lifts, and the buyer's own product drops in or looks out.
function Agaseke({ photo, mood }) {
  const [picture] = useState(() => readyCopy(photo));
  const [ready, setReady] = useState(false);
  // The lid stays shut until the photo is here, but never longer than three seconds.
  useEffect(() => { const wait = setTimeout(() => setReady(true), 3000); return () => clearTimeout(wait); }, []);
  return <div className={`agaseke ${ready ? `is-${mood}` : ''}`} aria-hidden="true">
    <svg className="agaseke-back" viewBox="0 0 96 112"><ellipse cx="48" cy="62" rx="35" ry="9" fill="#14251b"/></svg>
    <img src={picture} alt="" onLoad={() => setReady(true)} onError={showPlaceholder}/>
    <svg className="agaseke-front" viewBox="0 0 96 112">
      <path d="M13 62c0 6 15 10 35 10s35-4 35-10c1 17-3 33-11 42-4 4-14 6-24 6s-20-2-24-6C16 95 12 79 13 62Z" fill="#f3e6cd"/>
      <path d="M14 76l8 11 9-9 8 11 9-10 9 10 8-11 9 9 8-11" fill="none" stroke="#8a2f1c" strokeWidth="4" strokeLinejoin="round"/>
      <path d="M17 88l7 9 8-8 8 10 8-9 8 9 8-10 8 8 7-9" fill="none" stroke="#17231b" strokeWidth="3" strokeLinejoin="round"/>
      <path d="M13 62c0 6 15 10 35 10s35-4 35-10" fill="none" stroke="#d6b98a" strokeWidth="2.5"/>
    </svg>
    <svg className="agaseke-lid" viewBox="0 0 96 112">
      <path d="M48 12 86 60c0 7-17 11-38 11S10 67 10 60Z" fill="#f3e6cd"/>
      <path d="M36 28l6 7 6-6 6 6 6-7" fill="none" stroke="#17231b" strokeWidth="3" strokeLinejoin="round"/>
      <path d="M22 47l8 9 9-8 9 10 9-10 9 8 8-9" fill="none" stroke="#8a2f1c" strokeWidth="4" strokeLinejoin="round"/>
      <path d="M10 60c0 7 17 11 38 11s38-4 38-11" fill="none" stroke="#d6b98a" strokeWidth="2.5"/>
      <circle cx="48" cy="11" r="5" fill="#8a2f1c"/>
    </svg>
  </div>;
}

// The basket link in the header; phones have theirs in the bottom menu. It opens a small panel when something is added, and once when a buyer comes back to a basket they left.
export function BasketLink() {
  const { items, count, subtotal, lastAdded, ready, refresh } = useCart();
  const { pathname } = useLocation();
  const [panel, setPanel] = useState(null);
  const [calling, setCalling] = useState(0);
  const timer = useRef(0);
  const latest = useRef();
  const quiet = /^\/(cart|checkout|sign-in|sign-up|reset-password|admin|seller)/.test(pathname);
  latest.current = { items, quiet, panel };

  const close = () => { clearTimeout(timer.current); setPanel(null); };
  const closeSoon = seconds => { clearTimeout(timer.current); timer.current = setTimeout(() => setPanel(null), seconds * 1000); };
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { if (quiet) close(); }, [quiet]);

  // Added: wait for the flying photo to land, then say so.
  useEffect(() => {
    if (!lastAdded) return;
    stamp(LAST_USED);
    const wait = setTimeout(() => { if (latest.current.quiet || popup.open === 'guide') return; setPanel({ mood: 'adding', ...lastAdded }); closeSoon(7); }, 480);
    return () => clearTimeout(wait);
  }, [lastAdded]);

  // Back after half an hour or more, with things still in the basket: one reminder, at most twice a day, with today's prices and stock.
  const waiting = ready && count > 0;
  useEffect(() => {
    if (!waiting || lastAdded || Date.now() - read(LAST_USED) < 30 * MINUTE || Date.now() - read(LAST_REMINDED) < 12 * 60 * MINUTE) return;
    const wait = setTimeout(async () => {
      if (latest.current.quiet) return;
      const changes = await refresh().catch(() => []);
      setTimeout(() => {
        const { items: left, quiet: busy, panel: open } = latest.current;
        if (busy || open || popup.open || !left.length) return;
        stamp(LAST_REMINDED); stamp(LAST_USED);
        setPanel({ mood: 'waiting', product: (left.find(item => isLow(item.product)) || left[0]).product, changes, at: Date.now() });
        closeSoon(15);
      }, 50);
    }, 2500);
    return () => clearTimeout(wait);
  }, [waiting, quiet]);

  // Still browsing a while later: the basket gives a small shake, twice at most.
  useEffect(() => {
    if (!count || quiet || calling >= 2) return;
    const wait = setTimeout(() => { if (!latest.current.panel) setCalling(times => times + 1); }, 75e3);
    return () => clearTimeout(wait);
  }, [count, quiet, calling]);

  useEffect(() => { document.body.dataset.calling = calling; }, [calling]);
  useEffect(() => { document.body.classList.toggle('has-basket-peek', Boolean(panel)); if (panel) popup.open = 'basket'; else if (popup.open === 'basket') popup.open = ''; }, [panel]);
  useEffect(() => {
    if (!panel) return;
    const onKey = event => { if (event.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [panel]);

  const adding = panel?.mood === 'adding';
  const title = !panel ? '' : !adding ? `You left ${countOf(count)} in your basket` : panel.full ? `You already have all ${panel.product.stock} in your basket` : 'Added to your basket';
  const low = panel && !adding && isLow(panel.product);
  return <div className="basket-spot">
    <Link className={`nav-cart ${calling ? `is-calling-${calling}` : ''}`} to="/cart" onClick={close} aria-label={`Basket, ${countOf(count)}`}><ShoppingBag size={18}/><span>Basket</span><CountBadge count={count}/></Link>
    <div className="visually-hidden" role="status">{panel ? `${title}. ${countOf(count)}, ${money(subtotal)}.` : ''}</div>
    <AnimatePresence>
      {panel && count > 0 && <m.section key="panel" className="basket-peek" aria-label="Your basket" initial={{ opacity: 0, y: -14, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.97, transition: { duration: 0.16 } }} onPointerEnter={() => clearTimeout(timer.current)} onPointerLeave={() => closeSoon(4)} onFocus={() => clearTimeout(timer.current)}>
        <Agaseke key={panel.at} photo={photoOf(panel.product)} mood={panel.mood}/>
        <div className="basket-peek-words">
          <h2>{title}</h2>
          <p>{adding ? panel.product.name : low ? <b>Only {panel.product.stock} left of {panel.product.name}</b> : items.map(item => item.product.name).slice(0, 2).join(', ') + (items.length > 2 ? ` and ${items.length - 2} more` : '')}</p>
          {panel.changes?.map(change => <p key={change} className="basket-peek-change">{change}</p>)}
          <p className="basket-peek-total">{countOf(count)} <b>{money(subtotal)}</b></p>
        </div>
        <button type="button" className="basket-peek-close" onClick={close} aria-label="Close"><X size={19}/></button>
        <BuyingSteps done={2}/>
        <div className="basket-peek-actions"><Link className="button-amber" to="/cart" onClick={close}>Order now <ArrowRight size={17}/></Link><button type="button" onClick={close}>Keep looking</button></div>
      </m.section>}
    </AnimatePresence>
  </div>;
}
