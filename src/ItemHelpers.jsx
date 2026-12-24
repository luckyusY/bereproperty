import React, { useState } from 'react';
import { ArrowRight, Truck } from 'lucide-react';
import { figure, FIGURE } from './figure.js';
import { districts, money, whatsappUrl } from './data.js';
import { cm } from './shapes.js';

const DISTRICT = 'bereproperty-district';
const remembered = () => { try { return localStorage.getItem(DISTRICT) || ''; } catch { return ''; } };

// Move the wall and see what stays free. Drawn to scale from the shop's measurements.
export function FitCheck({ size, name }) {
  const w = Math.round(size.w * 100), h = Math.round((size.h || 0) * 100), d = size.d ? Math.round(size.d * 100) : 0;
  const low = Math.max(20, Math.round(w * 0.5 / 10) * 10), high = Math.round((w * 1.9 + 60) / 10) * 10;
  const [space, setSpace] = useState(Math.min(high, Math.round((w * 1.35) / 10) * 10));
  const spare = space - w, fits = spare >= 0, tall = Math.max(h || 90, FIGURE.height) + 26, box = h || 80, text = high * 0.034;
  return <section className="help-card help-fit" aria-label="Will it fit?">
    <h2>Will it fit?</h2>
    <svg viewBox={`-6 0 ${high + 12} ${tall + text * 2.6}`} role="img" aria-label={`${name}, ${w} cm wide, in a space of ${space} cm`}>
      <rect x="0" y="0" width={space} height={tall} className="fit-wall"/>
      <path d={`M0 0V${tall}H${space}V0`} className={`fit-room ${fits ? '' : 'is-tight'}`}/>
      <g transform={`translate(${Math.min(high - FIGURE.width, Math.max(w, space) + 8)} ${tall - FIGURE.height})`} className="fit-woman">{high - Math.max(w, space) > FIGURE.width + 4 && figure.map(path => <path key={path} d={path}/>)}</g>
      <rect x="0" y={tall - box} width={w} height={box} rx="3" className="fit-item"/>
      <text x={Math.min(w, high) / 2} y={tall - box / 2 + text * 0.35} fontSize={text * 1.15} textAnchor="middle" className="fit-size">{w} cm</text>
      {fits && spare > text * 4 && <text x={w + spare / 2} y={tall + text * 1.8} fontSize={text} textAnchor="middle">{spare} cm free</text>}
    </svg>
    <label>Width of your space: <b>{space} cm</b><input type="range" min={low} max={high} step="5" value={space} onChange={event => setSpace(Number(event.target.value))}/></label>
    <p role="status" className={fits ? 'is-good' : 'is-tight'}>{fits ? spare ? `Yes. ${spare} cm stay free.` : 'Yes, exactly. Measure again to be sure.' : `No. It is ${-spare} cm too wide.`}</p>
    {d > 0 && h > 0 && <small>For your door: the narrowest side is {Math.min(w, d, h)} cm.</small>}
  </section>;
}

// For things sold by the square metre.
export const soldByArea = product => /^(sq|square|m²|m2)/i.test(product.unit || '');
export function AreaCheck({ product, onUse }) {
  const [side, setSide] = useState({ length: '', width: '' }), [spare, setSpare] = useState(true);
  const area = Number(side.length) * Number(side.width), need = area > 0 ? Math.ceil(Number((area * (spare ? 1.05 : 1)).toFixed(3))) : 0;
  const field = (key, label) => <label>{label}<span><input type="number" inputMode="decimal" min="0" max="999" step="0.1" value={side[key]} onChange={event => setSide({ ...side, [key]: event.target.value })}/>m</span></label>;
  return <section className="help-card help-area" aria-label="How much do you need?">
    <h2>How much do you need?</h2>
    <div>{field('length', 'Length')}{field('width', 'Width')}</div>
    <label className="tick-row"><input type="checkbox" checked={spare} onChange={event => setSpare(event.target.checked)}/><span>Add 5% for cutting and breaking</span></label>
    <p role="status">{need > 0 ? <><b>{need.toLocaleString('en-US')} square metres</b><span>{money(need * product.price)}</span></> : 'Write the size of the place you want to cover.'}</p>
    {need > 0 && (need <= product.stock ? <button type="button" className="button-dark" onClick={() => onUse(need)}>Use this quantity <ArrowRight size={16}/></button> : <small>The shop has {product.stock.toLocaleString('en-US')} now. Ask when more will come.</small>)}
  </section>;
}

// Questions buyers ask in every shop, already written.
const questionsFor = (product, sized) => [
  product.stock > 0 ? 'Can I come and see it today?' : 'When will it be back?', 'What is your best price?',
  /furniture/i.test(product.category) ? 'Can you make it in another size or colour?' : 'What is the price for a large order?', 'Can you send me more photos?', sized ? 'How do you bring it into the house?' : 'What are the exact measurements?',
];
export function AskShop({ product, store, quantity, sized }) {
  const [district, setDistrict] = useState(remembered);
  if (!store.phone) return null;
  const link = `${window.location.origin}/products/${product.id}`, write = text => whatsappUrl(store.phone, `Hello ${store.name || 'there'}, about ${product.name} (${money(product.price)}): ${text} ${link}`);
  const choose = event => { setDistrict(event.target.value); try { localStorage.setItem(DISTRICT, event.target.value); } catch {} };
  return <>
    <section className="help-card help-ask" aria-label="Ask the shop">
      <h2>Ask {store.name || 'the shop'}</h2><p>Tap a question. It opens in WhatsApp, already written.</p>
      <ul>{questionsFor(product, sized).map(question => <li key={question}><a href={write(question)} target="_blank" rel="noopener noreferrer">{question}</a></li>)}</ul>
    </section>
    <section className="help-card help-delivery" aria-label="Delivery cost">
      <Truck size={30} aria-hidden="true"/><h2>How much is delivery?</h2>
      <p>The shop sets the price for your place.</p>
      <div><select aria-label="Your district" value={district} onChange={choose}><option value="">Choose your district</option>{Object.entries(districts).map(([province, names]) => <optgroup key={province} label={province}>{names.map(name => <option key={name}>{name}</option>)}</optgroup>)}</select>
        {district ? <a className="button-whatsapp" href={write(`how much is delivery of ${quantity} to ${district}, and when can it come?`)} target="_blank" rel="noopener noreferrer">Ask for {district}</a> : <button type="button" className="button-whatsapp" disabled>Ask the price</button>}</div>
    </section>
  </>;
}
export const measuresOf = size => [['Width', size.w], ['Depth', size.d], ['Height', size.h]].filter(([, value]) => value).map(([label, value]) => [label, cm(value)]);
