import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Plus } from 'lucide-react';
import * as m from 'motion/react-m';
import { groupBy, photoOf, showPlaceholder, useMarket } from './components.jsx';
import { imageUrl, money } from './data.js';
import { spread } from './shapes.js';
import './basket.css';

// Photo prints on a woven mat: the basket, and every page that would otherwise be empty. Each print has its own small angle, the same every time.
const angle = (id, index) => ((String(id).charCodeAt(String(id).length - 1) + index * 5) % 9) - 4;
export const Print = ({ product, index, children, size = 420 }) => <m.li layout={false} initial={{ opacity: 0, y: -46, scale: 1.14, rotate: angle(product.id, index) - 7 }} animate={{ opacity: 1, y: 0, scale: 1, rotate: angle(product.id, index) }} exit={{ opacity: 0, y: 70, scale: 0.8, rotate: angle(product.id, index) + 14, transition: { duration: 0.28 } }} transition={{ type: 'spring', stiffness: 260, damping: 20, delay: Math.min(index, 8) * 0.07 }}><img src={imageUrl(photoOf(product), size)} alt="" onError={showPlaceholder}/>{children}</m.li>;

// Products that can be bought now, from as many categories as possible. The same thing listed twice counts once, with its better photographed listing.
const photosIn = item => item.images?.length || 1;
export function useOffers(count, avoid) {
  const { items } = useMarket();
  const named = new Map();
  items.filter(item => item.stock > 0 && photoOf(item) && String(item.id) !== String(avoid)).forEach(item => { const key = item.name.toLowerCase(), had = named.get(key); if (!had || photosIn(item) > photosIn(had)) named.set(key, item); });
  const shelves = [...groupBy(spread([...named.values()]), item => item.category).values()], mixed = [];
  for (let row = 0; mixed.length < Math.min(count, named.size); row += 1) shelves.forEach(shelf => shelf[row] && mixed.push(shelf[row]));
  return mixed.slice(0, count);
}

// What a tap on a print does: open the product, put it in the basket, or save it.
const acts = { add: ['Put', 'in the basket', Plus], save: ['Save', '', Heart] };
export function Offers({ products, act, onAct }) {
  const [verb, end, Icon] = acts[act] || [];
  return <ul className="mat-prints">{products.map((product, index) => <Print key={product.id} product={product} index={index}>
    {act ? <button type="button" onClick={() => onAct(product)} aria-label={`${verb} ${product.name} ${end}`.trim()}><b>{money(product.price)}</b> {product.name}<i><Icon size={18}/></i></button> : <Link to={`/products/${product.id}`}><b>{money(product.price)}</b> {product.name}</Link>}
  </Print>)}</ul>;
}

// Three prints beside the sign-in form. Phones do not have room for them.
export function AsidePrints() {
  const offers = useOffers(3);
  return offers.length ? <ul className="mat-prints aside-prints" aria-hidden="true">{offers.map((product, index) => <Print key={product.id} product={product} index={index}><span><b>{money(product.price)}</b> {product.name}</span></Print>)}</ul> : null;
}

export default function OnMat({ title, text, children, act, onAct, avoid, inset = false, heading: Heading = inset ? 'h2' : 'h1' }) {
  const wide = matchMedia('(min-width: 761px)').matches, offers = useOffers(wide ? 5 : 4, avoid);
  return <section className={`mat is-empty ${inset ? 'is-inset' : ''}`}><div className={inset ? 'mat-in' : 'shell'}>
    <div className="mat-words"><Heading>{title}</Heading><p>{text}</p><div className="mat-actions">{children}</div></div>
    {offers.length > 0 && <Offers products={offers} act={act} onAct={onAct}/>}
  </div></section>;
}
