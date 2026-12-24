import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Pause, Play } from 'lucide-react';
import { useInView, useReducedMotion } from 'motion/react';
import { api } from '../api.js';
import { useMarket } from '../components.jsx';
import { useAuth } from '../contexts.jsx';
import { supportPhone } from '../data.js';
import { useOccasion } from '../festive/calendar.js';
import { useStill } from '../festive/still.js';
import { install, useInstall } from '../install.js';
import { adsFor } from './library.js';
import Moving, { firstPhoto } from './Moving.jsx';
import { defaults } from './places.js';
import './ads.css';

// The admin's own ads and choices are read once for the whole visit.
let asked, known = null;
const ask = () => asked ||= api('/ads').then(data => ({ own: data.items || [], settings: { ...defaults, ...data.settings } })).catch(() => ({ own: [], settings: defaults })).then(data => known = data);
export function useAdSettings() { const [data, setData] = useState(known); useEffect(() => { let active = true; ask().then(result => active && setData(result)); return () => { active = false; }; }, []); return data; }

// Each ad is counted once in a visit when it is seen, and when its button is pressed.
const counted = new Set();
const nameOf = ad => ad.own ? ad.id : ad.kind;
const count = (ad, what) => { const name = nameOf(ad), key = `${name}-${what}`; if (counted.has(key)) return; counted.add(key); api(`/ads/${name}/${what}`, { method: 'POST', keepalive: true }).catch(() => {}); };

export function AdFace({ ad, on, still, onStill, inert, near = true }) {
  const outside = /^https:/.test(ad.to || ''), words = <>{ad.button} <ArrowRight size={16}/></>, button = { className: `ad-button ${['amber', 'sand'].includes(ad.paint) ? 'is-dark' : ''}`, onClick: () => count(ad, 'used') };
  return <article className={`ad ad-${ad.paint || 'forest'}`} inert={inert || undefined} data-long={ad.title.length > 22 || undefined}>
    <div className="ad-words"><h3>{ad.title}{ad.accent && <em>{ad.accent}</em>}</h3>{ad.text && <p>{ad.text}</p>}
      {ad.button && (ad.action === 'install' ? <button type="button" {...button} onClick={() => { count(ad, 'used'); install(); }}>{words}</button> : ad.to && (outside ? <a href={ad.to} target="_blank" rel="noopener noreferrer" {...button}>{words}</a> : <Link to={ad.to} {...button}>{words}</Link>))}</div>
    <div className="ad-picture">{near && <Moving ad={ad} on={on}/>}</div>
    {onStill && <button type="button" className="ad-still" onClick={onStill} aria-label={still ? 'Let the ads move' : 'Stop everything moving'}>{still ? <Play size={14}/> : <Pause size={14}/>}</button>}
  </article>;
}

// What every slot on the page is showing now, so that no two show the same.
const showing = new Map();
let slots = 0;
const seed = Math.floor(Math.random() * 997);

function Stage({ list, seconds, late = 0 }) {
  const box = useRef(null), [id] = useState(() => ++slots);
  // Photos are fetched when the ad is close to the screen, and it moves only while it is on the screen.
  const near = useInView(box, { margin: '400px 0px', once: true }), seen = useInView(box, { amount: 0.45 }), calm = useReducedMotion() || Boolean(navigator.connection?.saveData), [still, setStill] = useStill();
  const [held, setHeld] = useState(false);
  // Never the same ad twice on a page, and two of one category only when there is nothing else.
  const free = from => {
    const others = [...showing].filter(([slot]) => slot !== id).map(([, ad]) => ad), turn = list.map((_, step) => (from + step) % list.length), fresh = turn.filter(at => !others.some(ad => ad.id === list[at].id));
    return fresh.find(at => !list[at].category || !others.some(ad => ad.category === list[at].category)) ?? fresh[0] ?? from % list.length;
  };
  const [state, setState] = useState(() => { const at = free(0); showing.set(id, list[at]); return { at, before: null }; });
  useEffect(() => () => showing.delete(id), []);
  const ad = list[state.at % list.length], before = state.before !== null && list[state.before], on = seen && !still && !calm;
  useEffect(() => { if (seen) count(ad, 'shown'); }, [seen, ad.id]);
  useEffect(() => {
    if (!on || held || list.length < 2) return undefined;
    let wait, active = true;
    const turn = () => {
      if (document.hidden) { wait = setTimeout(turn, 2000); return; }
      const next = free(state.at + 1);
      if (next === state.at) return;
      // The next one is shown only when its first photo is here.
      const go = () => { if (!active) return; showing.set(id, list[next]); setState({ at: next, before: state.at }); };
      const src = firstPhoto(list[next]);
      if (!src) { go(); return; }
      const image = new Image(); image.onload = image.onerror = go; image.src = src;
    };
    wait = setTimeout(turn, (seconds + (state.before === null ? late : 0)) * 1000);
    return () => { active = false; clearTimeout(wait); };
  }, [on, held, state.at, list]);
  return <div ref={box} className="ad-stage" onPointerEnter={event => event.pointerType === 'mouse' && setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={event => event.target.matches(':focus-visible') && setHeld(true)} onBlur={() => setHeld(false)}>
    {before && <AdFace key={before.id} ad={before} inert/>}
    <div key={ad.id} className={before ? 'ad-new' : undefined}><AdFace ad={ad} on={on} near={near} still={still} onStill={calm ? null : () => setStill(!still)}/></div>
  </div>;
}

// place: where it stands, see places.js. count: how many side by side on a wide screen. avoid: products already on the page. only: a shop page shows nothing of other shops.
const NONE = [];
export default function AdSlot({ place, count: side = 1, card = false, avoid = NONE, only, className = '' }) {
  const { items: all } = useMarket(), market = only || all, { user, loading } = useAuth(), occasion = useOccasion(), installable = useInstall(), data = useAdSettings();
  const list = useMemo(() => data && !loading ? adsFor(place, { own: data.own, market, user, occasion, installable, supportPhone }, data.settings, avoid, seed + place.length * 7) : [], [data, market, user, loading, occasion, installable, place, avoid.map(item => item.id).join()]);
  if (!list.length) return null;
  const both = side > 1 && list.length > 3 && matchMedia('(min-width: 761px)').matches;
  return <aside className={`ads ${both ? 'is-pair' : ''} ${card ? 'is-card' : ''} ${className}`} aria-label="Ads">{(both ? [0, 1] : [0]).map(index => <Stage key={`${index}-${list.length}`} list={list} seconds={data.settings.seconds} late={index * data.settings.seconds / 2}/>)}</aside>;
}
