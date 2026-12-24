import React, { useEffect, useState } from 'react';
import { Check, CheckCheck, Heart } from 'lucide-react';
import { showPlaceholder } from '../components.jsx';
import { imageUrl, money } from '../data.js';
import { MARK } from '../Brand.jsx';
import { Seal } from '../Verified.jsx';

// The moving part of an ad: real photos, filmed like a product commercial. Everything stops when "on" is false, and then shows its best moment.
const Photo = ({ src, width = 900, ...props }) => <img src={/^blob:/.test(src) ? src : imageUrl(src, width)} alt="" draggable={false} onError={showPlaceholder} {...props}/>;
function useBeat(on, seconds) {
  const [beat, setBeat] = useState(0);
  useEffect(() => { if (!on) return undefined; const every = setInterval(() => { if (!document.hidden) setBeat(count => count + 1); }, seconds * 1000); return () => clearInterval(every); }, [on, seconds]);
  return beat;
}

// Short shots with a slow camera. A product with one photo is filmed whole, then from close by.
const camera = ['in', 'left', 'out', 'right'];
const close = [{}, { x: 28, y: 42, zoom: 1.75 }, { x: 72, y: 62, zoom: 1.9 }];
function Reel({ shots, on }) {
  const film = shots.length > 2 ? shots.map(shot => ({ ...shot })) : shots.flatMap(shot => close.map(view => ({ ...shot, ...view })));
  const beat = useBeat(on, 2.4), at = beat % film.length, before = beat ? film[(at + film.length - 1) % film.length] : null;
  const shot = (view, key, className) => <div key={key} className={`mv-shot ${className}`} style={{ '--x': `${view.x ?? 50}%`, '--y': `${view.y ?? 50}%`, '--zoom': view.zoom || 1.06 }}><Photo src={view.src} className={`cam-${camera[key % 4]}`}/>{view.label && <span className="mv-label"><b>{view.label}</b>{view.price}</span>}</div>;
  return <>{before && shot(before, beat - 1, 'is-before')}{shot(film[at], beat, beat ? `cut-${beat % 3}` : '')}</>;
}

// Every colour stands side by side, and each opens in turn.
function Colours({ shots, on }) {
  const at = useBeat(on, 2.1) % shots.length;
  return <div className="mv-colours">{shots.slice(0, 6).map((shot, index) => <div key={shot.src} className={index === at ? 'is-open' : ''}><Photo src={shot.src} width={760}/><span className="mv-label"><b>{shot.label}</b>{shot.price}</span></div>)}</div>;
}
// A lamp moves over the product in the dark, then the lights go on.
const Light = ({ shots }) => <div className="mv-light"><Photo src={shots[0].src}/><Photo src={shots[0].src}/></div>;

const metres = value => `${Math.round(value * 100)} cm`;
const Size = ({ shots, size }) => <div className="mv-size"><div><Photo src={shots[0].src}/></div><i className="is-wide"><b>{metres(size.w)}</b></i><i className="is-high"><b>{metres(size.h)}</b></i></div>;

function Wall({ shots }) {
  const enough = shots.length >= 6 ? shots : [...shots, ...shots, ...shots, ...shots, ...shots, ...shots].slice(0, 6), rows = [0, 1, 2].map(row => enough.filter((_, index) => index % 3 === row).slice(0, 6));
  return <div className="mv-wall">{rows.map((row, index) => { const four = row.length < 4 ? [...row, ...row, ...row, ...row].slice(0, 4) : row; return <div key={index}>{[...four, ...four].map((shot, position) => <Photo key={position} src={shot.src} width={280}/>)}</div>; })}</div>;
}

const Phone = ({ children, className = '' }) => <div className={`mv-phone ${className}`}><i/>{children}</div>;
const Order = ({ product }) => { const shop = product.seller || product.store || {}; return <div className="mv-desk"><Phone className="is-chat"><p><b>{(shop.name || 'Shop').charAt(0).toUpperCase()}</b>{shop.name || 'Local shop'}</p><div>
  <span className="mv-msg is-mine"><Photo src={product.image || product.images?.[0]?.url || product.images?.[0]} width={280}/>1 × {product.name}<br/>{money(product.price)}<CheckCheck size={14}/></span><span className="mv-msg">Yes, we have it. Where do we deliver?</span><span className="mv-msg is-mine">Kimironko<CheckCheck size={14}/></span></div></Phone></div>; };

const Camera = ({ product }) => <div className="mv-camera"><Photo src={product.image || product.images?.[0]?.url || product.images?.[0]}/><i className="is-focus"/><i className="is-flash"/><span className="mv-listed"><Check size={16}/><b>{money(product.price)}</b></span><i className="is-shutter"/></div>;
const Saved = ({ product }) => <div className="mv-heart"><Photo src={product.image || product.images?.[0]?.url || product.images?.[0]}/><span><Heart size={30} fill="currentColor"/></span></div>;
const Badge = ({ product }) => <div className="mv-badge"><Photo src={product.image || product.images?.[0]?.url || product.images?.[0]}/><span><Seal size={130}/></span></div>;
const App = ({ product }) => <div className="mv-desk"><Phone className="is-app"><Photo src={product.image || product.images?.[0]?.url || product.images?.[0]} width={400}/><span><svg viewBox="0 0 100 100" aria-hidden="true"><path d={MARK} fillRule="evenodd"/></svg></span></Phone></div>;
// The price turns over like the board in a station, from the old price to the new one.
function Cut({ shots, was, price }) {
  const now = price.toLocaleString('en-US'), old = was.toLocaleString('en-US').padStart(now.length, ' ');
  return <div className="mv-cut"><Photo src={shots[0].src} className="cam-in"/><span aria-hidden="true"><small>RWF</small>{[...old].map((letter, index) => <i key={index} style={{ '--late': `${index * 0.07}s` }}><b>{letter}</b><b>{now.padStart(old.length, ' ')[index]}</b></i>)}</span></div>;
}
// Out-of-focus lamps, as a camera sees them at night.
const GLOW = [[8, 20, 74, 0], [22, 66, 52, 1], [35, 14, 44, 2], [46, 78, 88, 0], [58, 26, 60, 3], [70, 70, 48, 1], [82, 18, 82, 2], [92, 58, 58, 0], [14, 90, 40, 3], [64, 6, 36, 1]];
const Holiday = ({ shots, on }) => <div className="mv-holiday"><Reel shots={shots} on={on}/>{GLOW.map(([x, y, size, tint], index) => <i key={index} className={`tint-${tint}`} style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, '--late': `${-index * 0.9}s` }}/>)}</div>;
// A GIF is sent in the smallest moving format the browser knows, often ten times lighter. While it should stand still, only its first picture is shown.
const gifUrl = (src, on) => /^blob:/.test(src) ? src : src.replace('/image/upload/', `/image/upload/${on ? 'f_auto:animated' : 'pg_1,f_auto'},q_auto,c_limit,w_720/`);
const Picture = ({ shots, on }) => !shots[0] ? null : shots[0].moving ? <img className="mv-gif" src={gifUrl(shots[0].src, on)} alt="" draggable={false} onError={showPlaceholder}/> : <Photo className="mv-gif cam-in" src={shots[0].src}/>;

const moves = { reel: Reel, colours: Colours, light: Light, size: Size, wall: Wall, order: Order, camera: Camera, heart: Saved, badge: Badge, app: App, cut: Cut, holiday: Holiday, picture: Picture };
export default function Moving({ ad, on }) { const Move = moves[ad.move] || Reel; return <div className={`mv ${on ? 'is-on' : ''}`} aria-hidden="true"><Move {...ad} on={on}/></div>; }
export const firstPhoto = ad => { if (ad.shots?.[0]?.moving) return gifUrl(ad.shots[0].src, true); const shot = ad.shots?.[0]?.src || ad.product?.image || ad.product?.images?.[0]?.url; return shot && !/^blob:/.test(shot) ? imageUrl(shot, ad.move === 'wall' ? 280 : ad.move === 'colours' ? 760 : 900) : ''; };
