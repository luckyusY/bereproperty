import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, MessageCircle, Phone, Pointer, X } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { useAuth, useCart } from './contexts.jsx';
import { photoOf, showPlaceholder } from './components.jsx';
import { imageUrl, money, supportPhone, telUrl, whatsappUrl } from './data.js';
import Woman from './Woman.jsx';
import { findOrder, markAsked, markFollowed, markSent, markTip, popup, quietOrder, resetTips, tipSeen, unansweredOrder } from './guide.js';

const stages = ['Choose', 'Basket', 'WhatsApp'];
// The path to buying. `done` counts the finished steps.
export function BuyingSteps({ done }) {
  return <ol className="buying-steps" aria-label={`Step ${Math.min(done + 1, 3)} of 3`}>{stages.map((stage, index) => <li key={stage} className={index < done ? 'is-done' : index === done ? 'is-now' : ''}><i>{index < done ? <Check size={13} strokeWidth={3.5}/> : index + 1}</i>{stage}</li>)}</ol>;
}

// Phones have a menu along the bottom edge, and nothing behind it counts as seen.
const floor = () => innerHeight - (document.querySelector('.app-menu')?.offsetHeight || 0);
const seen = element => { if (!element?.checkVisibility?.({ visibilityProperty: true })) return false; const box = element.getBoundingClientRect(); return box.bottom > 140 && box.top < floor() - 8; };
const firstSeen = selector => [...document.querySelectorAll(selector)].find(element => !element.disabled && !element.closest('[inert]') && seen(element));

const tips = {
  choose: { step: 1, pose: 'point', target: '.card-add:not(.is-added)', title: 'Find something you like', text: 'Tap the photo to see more. Tap Add to put it in your basket.' },
  add: { step: 2, pose: 'basket', target: '.purchase-button, .mobile-purchase-bar .button-amber', title: 'Want it? Add it here', text: 'You pay nothing on this site.' },
  order: { step: 3, pose: 'phone', target: '.basket-shop .button-whatsapp, .basket-bar .button-whatsapp', title: 'Last step', text: 'Your order is already written. Tap here, then press send in WhatsApp.' },
};

// A small bubble that points at the next button and moves with it.
function Tip({ name, focus, onClose, onSkip }) {
  const { step, pose, target, title, text } = tips[name];
  const bubble = useRef(null), ring = useRef(null);
  const [dim, setDim] = useState(focus);
  // A tip nobody asked for leaves by itself.
  const leave = useRef(onClose);
  leave.current = onClose;
  useEffect(() => { if (focus) return; const wait = setTimeout(() => leave.current(), 14e3); return () => clearTimeout(wait); }, [focus]);
  useLayoutEffect(() => {
    let frame = 0;
    const place = () => {
      frame = 0;
      const button = firstSeen(target), box = bubble.current;
      if (!box) return;
      box.style.visibility = ring.current.style.visibility = button ? 'visible' : 'hidden';
      if (!button) return;
      const at = button.getBoundingClientRect(), wide = document.documentElement.clientWidth;
      const above = at.top - box.offsetHeight - 18 > 132 || at.bottom + box.offsetHeight + 18 > floor();
      const left = Math.max(12, Math.min(wide - box.offsetWidth - 12, at.left + at.width / 2 - box.offsetWidth / 2));
      box.style.transform = `translate(${left}px, ${above ? at.top - box.offsetHeight - 16 : at.bottom + 16}px)`;
      box.style.setProperty('--point', `${Math.max(22, Math.min(box.offsetWidth - 22, at.left + at.width / 2 - left))}px`);
      box.dataset.side = above ? 'above' : 'below';
      Object.assign(ring.current.style, { transform: `translate(${at.left - 5}px, ${at.top - 5}px)`, width: `${at.width + 10}px`, height: `${at.height + 10}px`, borderRadius: `${parseFloat(getComputedStyle(button).borderTopLeftRadius) + 5}px` });
    };
    const soon = () => { frame ||= requestAnimationFrame(place); };
    const moved = () => { setDim(false); soon(); };
    place();
    const settle = setInterval(soon, 350);
    addEventListener('scroll', soon, { passive: true });
    addEventListener('resize', soon);
    addEventListener('touchmove', moved, { passive: true });
    addEventListener('wheel', moved, { passive: true });
    return () => { cancelAnimationFrame(frame); clearInterval(settle); removeEventListener('scroll', soon); removeEventListener('resize', soon); removeEventListener('touchmove', moved); removeEventListener('wheel', moved); };
  }, [target]);
  return <>
    <span ref={ring} className={`tip-ring ${dim ? 'is-dim' : ''}`} aria-hidden="true"><Pointer size={34} strokeWidth={1.6}/></span>
    <div ref={bubble} className="tip" role="status"><m.div className="tip-card" initial={{ opacity: 0, scale: 0.7, y: 14 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 24 }}>
      <Woman pose={pose}/>
      <small>Step {step} of 3</small>
      <b>{title}</b>
      <p>{text}</p>
      <div><button type="button" onClick={onClose}>Got it</button><button type="button" className="tip-skip" onClick={onSkip}>No more tips</button></div>
    </m.div></div>
  </>;
}

// Shows the three steps being done, one after the other, then waits.
const demo = ['wave', 'point', 'basket', 'phone', 'point', 'basket', 'phone', 'wave'];
function Welcome({ onShow, onClose }) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (at === demo.length - 1 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const wait = setTimeout(() => setAt(at + 1), at ? 2100 : 1700);
    return () => clearTimeout(wait);
  }, [at]);
  return <>
    <Woman pose={demo[at]}/>
    <h2>New here? Buying takes 3 steps</h2>
    <p>Choose a product, put it in your basket, then send the order to the shop on WhatsApp. No account needed.</p>
    <BuyingSteps done={Math.max(0, ['point', 'basket', 'phone'].indexOf(demo[at]))}/>
    <div className="guide-actions"><button type="button" className="button-amber" onClick={onShow}>Show me</button><button type="button" onClick={onClose}>I know how</button></div>
  </>;
}

function Sheet({ label, onClose, children }) {
  useEffect(() => {
    const onKey = event => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });
  return <m.section className="guide-sheet" role="dialog" aria-label={label} initial={{ opacity: 0, y: 90 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 340, damping: 30 }} exit={{ opacity: 0, y: 40, transition: { duration: 0.16 } }}>
    <button type="button" className="guide-close" onClick={onClose} aria-label="Close"><X size={20}/></button>
    {children}
  </m.section>;
}

// Never interrupt someone who is typing, has a menu open or is turning a product in 3D.
const occupied = () => Boolean(document.activeElement?.matches('input, textarea, select') || document.querySelector('[aria-expanded="true"], .view3d, .size-view, dialog[open]'));

const questions = ['Is it still available?', 'Do you deliver, and what does it cost?', 'Can I come and see it?'];

export default function Guide() {
  const { user, loading } = useAuth();
  const cart = useCart();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [sheet, setSheet] = useState(null);
  const [tip, setTip] = useState(null);
  const now = useRef();
  const seller = user?.role === 'seller' || user?.role === 'admin';
  const quiet = loading || seller || /^\/(checkout|sign-in|sign-up|reset-password|admin|seller|account)/.test(pathname);
  const page = pathname === '/cart' ? 'cart' : /\/products\//.test(pathname) ? 'product' : pathname === '/' || /^\/(shop|categories|stores|tenants|saved)/.test(pathname) ? 'list' : 'other';
  const { count, items, subtotal } = cart;
  now.current = { quiet, page, count, items, sheet, tip };

  const open = value => { popup.open = 'guide'; setTip(null); setSheet(value); };
  const close = () => { if (popup.open === 'guide') popup.open = ''; setSheet(null); };
  const free = () => !popup.open && !now.current.sheet && !now.current.quiet && !occupied();
  const show = (name, focus = false) => { popup.open = 'guide'; setTip({ name, focus }); };
  const endTip = () => { if (tip) markTip(tip.name); if (popup.open === 'guide') popup.open = ''; setTip(null); };

  // Back from WhatsApp, or back on another day: was the order sent, and did the shop reply?
  useEffect(() => {
    if (quiet) return;
    const timers = [];
    const check = () => {
      if (document.visibilityState !== 'visible' || now.current.quiet || now.current.sheet) return;
      const order = unansweredOrder();
      if (order) { popup.open = ''; markAsked(order); open({ kind: 'sent', order }); return; }
      const waiting = free() && quietOrder();
      if (waiting) open({ kind: 'reply', order: waiting });
    };
    const returned = () => timers.push(setTimeout(check, 500));
    const ordered = () => { setTip(null); timers.push(setTimeout(check, 5000)); };
    timers.push(setTimeout(check, 1400));
    document.addEventListener('visibilitychange', returned);
    addEventListener('bere-order', ordered);
    return () => { timers.forEach(clearTimeout); document.removeEventListener('visibilitychange', returned); removeEventListener('bere-order', ordered); };
  }, [quiet]);

  // One tip for the step this buyer is on. Doing the step without help counts as knowing it.
  useEffect(() => {
    if (now.current.tip && !now.current.sheet && popup.open === 'guide') popup.open = '';
    setTip(null);
    if (count > 0) { markTip('welcome'); markTip('choose'); markTip('add'); }
    if (quiet) return;
    const name = page === 'cart' && count ? 'order' : page === 'product' && !count ? 'add' : page === 'list' && !count ? (tipSeen('welcome') ? null : 'welcome') : null;
    if (!name || tipSeen(name)) return;
    let wait;
    const begin = () => {
      // On a computer the home page already greets newcomers beside the banner, so the card waits for another page.
      if (name === 'welcome' && document.querySelector('.side-guide .woman')?.checkVisibility()) return;
      if (!free()) { wait = setTimeout(begin, 1500); return; }
      if (name === 'welcome') { markTip('welcome'); open({ kind: 'welcome' }); } else show(name);
    };
    wait = setTimeout(begin, name === 'order' ? 900 : name === 'welcome' ? 3000 : 7000);
    return () => clearTimeout(wait);
  }, [pathname, quiet, count > 0, cart.lastAdded]);

  // Still looking at the same product after a while: offer the questions buyers usually have. Once per visit.
  useEffect(() => {
    if (quiet || page !== 'product' || count || sessionStorage.getItem('bereproperty-asked')) return;
    let wait;
    const begin = () => {
      const ask = document.querySelector('.product-purchase .button-whatsapp');
      if (!ask) return;
      if (!free()) { wait = setTimeout(begin, 5000); return; }
      sessionStorage.setItem('bereproperty-asked', '1');
      open({ kind: 'questions', name: document.querySelector('.purchase-heading h1')?.innerText, phone: ask.href.match(/wa\.me\/(\d+)/)?.[1] });
    };
    wait = setTimeout(begin, 40e3);
    return () => clearTimeout(wait);
  }, [pathname, quiet, count > 0]);
  useEffect(() => { if (now.current.sheet?.kind === 'questions') close(); }, [pathname]);

  // "Show me" on the home page or in the welcome card.
  const showMe = () => {
    resetTips(); close();
    const card = firstSeen('.product-card .card-add') || document.querySelector('.product-card .card-add:not(:disabled)');
    if (!card) return navigate('/shop');
    card.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    setTimeout(() => show('choose', true), 650);
  };
  useEffect(() => { addEventListener('bere-show-me', showMe); return () => removeEventListener('bere-show-me', showMe); });

  function sent(order) {
    markSent(order);
    order.items.forEach(item => cart.remove(item.id));
    const next = now.current.items.find(({ product }) => !order.items.some(item => item.id === String(product.id)));
    open({ kind: 'next', order, more: next && (next.product.seller || next.product.store || {}).name });
  }

  const order = sheet?.order;
  const barShown = !quiet && page === 'list' && count > 0;
  useEffect(() => { document.body.classList.toggle('has-order-bar', barShown); return () => document.body.classList.remove('has-order-bar'); }, [barShown]);

  return <>
    {barShown && <Link className={`order-bar ${sheet ? 'is-under' : ''}`} to="/cart">
      <span className="order-bar-photos" aria-hidden="true">{items.slice(-3).map(({ product }) => <img key={product.id} src={imageUrl(photoOf(product), 160)} alt="" onError={showPlaceholder}/>)}</span>
      <span><small>{count} {count === 1 ? 'item' : 'items'} in your basket</small><b>{money(subtotal)}</b></span>
      <span className="order-bar-go">Order now <ArrowRight size={17}/></span>
    </Link>}
    {tip && !sheet && !quiet && <Tip key={tip.name} name={tip.name} focus={tip.focus} onClose={endTip} onSkip={() => { markTip('off'); endTip(); }}/>}
    <div aria-live="polite"><AnimatePresence>
      {sheet && !quiet && <Sheet key={sheet.kind} label="Help with your order" onClose={close}>
        {sheet.kind === 'welcome' && <Welcome onShow={showMe} onClose={close}/>}
        {sheet.kind === 'sent' && <>
          <Woman pose="ask"/>
          <h2>Did you send your order to {order.name}?</h2>
          <p>{order.items.map(item => `${item.quantity} × ${item.name}`).join(', ')}</p>
          <div className="guide-actions"><button type="button" className="button-amber" onClick={() => sent(findOrder(order.id) || order)}><Check size={17}/> Yes, sent</button><a className="button-whatsapp" href={order.url} target="_blank" rel="noopener noreferrer"><MessageCircle size={17}/> Open WhatsApp</a></div>
          {order.phone && <a className="guide-other" href={telUrl(order.phone)}><Phone size={15}/> WhatsApp not working? Call the shop</a>}
        </>}
        {sheet.kind === 'next' && <>
          <Woman pose="happy"/>
          <h2>Your order is with {order.name}</h2>
          <BuyingSteps done={3}/>
          <ol className="guide-next"><li>The shop checks its stock and answers you on WhatsApp.</li><li>Agree on delivery and the final price.</li><li>Pay the shop only after it confirms.</li></ol>
          <div className="guide-actions">{sheet.more ? <Link className="button-amber is-long" to="/cart" onClick={close}>Now order from {sheet.more} <ArrowRight size={17}/></Link> : <button type="button" className="button-amber" onClick={close}>Done</button>}</div>
        </>}
        {sheet.kind === 'reply' && <>
          <Woman pose="ask"/>
          <h2>Did {order.name} answer you?</h2>
          <p>You ordered {order.items.map(item => `${item.quantity} × ${item.name}`).join(', ')}.</p>
          <div className="guide-actions"><button type="button" className="button-amber" onClick={() => { markFollowed(order); close(); }}><Check size={17}/> Yes</button><button type="button" onClick={() => { markFollowed(order); setSheet({ kind: 'noreply', order }); }}>No answer yet</button></div>
        </>}
        {sheet.kind === 'noreply' && <>
          <Woman pose="call"/>
          <h2>Let’s get you an answer</h2>
          <p>A call is often fastest. If the shop still does not answer, tell us and we will contact it.</p>
          <div className="guide-actions">{order.phone && <a className="button-amber" href={telUrl(order.phone)}><Phone size={17}/> Call the shop</a>}<a className="button-whatsapp" href={whatsappUrl(supportPhone, `Hello BereProperty, ${order.name} has not answered my order: ${order.items.map(item => `${item.quantity} × ${item.name}`).join(', ')}. Can you help?`)} target="_blank" rel="noopener noreferrer"><MessageCircle size={17}/> Ask BereProperty</a></div>
        </>}
        {sheet.kind === 'questions' && <>
          <Woman pose="phone"/>
          <h2>Questions before you order?</h2>
          <p>Tap one to ask the shop on WhatsApp.</p>
          <div className="guide-questions">{questions.map(question => <a key={question} href={whatsappUrl(sheet.phone, `Hello, about ${sheet.name} on BereProperty: ${question.charAt(0).toLowerCase()}${question.slice(1)} ${window.location.origin}${pathname}`)} target="_blank" rel="noopener noreferrer" onClick={close}>{question}<ArrowRight size={16}/></a>)}</div>
        </>}
      </Sheet>}
    </AnimatePresence></div>
  </>;
}
