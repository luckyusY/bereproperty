import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import { AnimatePresence, useInView, useReducedMotion } from 'motion/react';
import * as m from 'motion/react-m';
import { api } from './api.js';
import { groupBy, photoOf, showPlaceholder, usePhotoTrack } from './components.jsx';
import { imageUrl, money, slugify } from './data.js';

const SECONDS = 7;
const enter = { hidden: { opacity: 0, y: 22 }, show: { opacity: 1, y: 0 } };
const inTurn = { hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } } };

// Colour names shops put after the dash in a product name: the swatch, then the banner background.
const colours = {
  black: ['#26282a', '#24272b'], blue: ['#1259d6', '#0d2f6e'], brown: ['#b08a64', '#54392a'], green: ['#0f7a66', '#0c4a40'], white: ['#f3f1ea', '#5b5348'],
  red: ['#c22f2f', '#6d1c1f'], grey: ['#8d9296', '#3f464b'], gray: ['#8d9296', '#3f464b'], cream: ['#eadfc6', '#5f5038'], beige: ['#dccbae', '#5f5038'],
};
const slugOf = product => (product.store || product.seller || {}).slug;

// Banners are made from what shops have in stock now, so prices are always right and a sold-out range drops off by itself.
export function findBanners(items) {
  const ready = items.filter(item => item.stock > 0 && photoOf(item));
  const largest = groups => [...groups].filter(([, group]) => group.length >= 3).sort((a, b) => b[1].length - a[1].length)[0];
  const coloured = largest(groupBy(ready, item => {
    const [base, colour, extra] = item.name.split(' — ');
    return !extra && colours[colour?.trim().toLowerCase()] && `${base}|${slugOf(item)}`;
  }))?.[1];
  const range = largest(groupBy(ready.filter(item => !coloured?.includes(item)), item => {
    const words = item.name.split(/\s+/);
    return words.length > 2 && !/\d/.test(words[0] + words[1]) && `${words[0]} ${words[1]}`.toLowerCase();
  }))?.[1];
  return { coloured, range: range?.sort((a, b) => a.price - b.price).slice(0, 5) };
}

const Rise = ({ as: Tag = m.div, ...props }) => <Tag variants={enter} {...props}/>;

function ColourBanner({ products, active }) {
  const options = products.map(product => { const [name, colour] = product.name.split(' — '); return { product, name, colour, tones: colours[colour.trim().toLowerCase()] }; });
  const [chosen, setChosen] = useState(() => Math.max(0, options.findIndex(option => option.colour.trim().toLowerCase() === 'blue')));
  const { product, name, colour, tones } = options[Math.min(chosen, options.length - 1)];
  return <m.div className="banner banner-colour" initial={false} animate={{ backgroundColor: tones[1] }} transition={{ duration: 0.45 }}>
    <div className="shell banner-inner">
      <m.div className="banner-copy" variants={inTurn} initial="hidden" animate={active ? 'show' : 'hidden'}>
        <Rise as={m.h2}>{name}. <em>Pick your colour.</em></Rise>
        <Rise className="swatches" role="group" aria-label="Colour">{options.map((option, index) => <button type="button" key={option.product.id} aria-label={option.colour} aria-pressed={option.product === product} onClick={() => setChosen(index)}><i style={{ background: option.tones[0] }}/></button>)}</Rise>
        <Rise className="banner-price" aria-live="polite"><span>{colour}</span><b>{money(product.price)}</b></Rise>
        <Rise><Link className="button-amber" to={`/products/${product.id}`}>See this one <ArrowRight size={17}/></Link></Rise>
      </m.div>
      <Link className="banner-photo" to={`/products/${product.id}`} tabIndex={-1} aria-hidden="true">
        <AnimatePresence initial={false}>
          <m.img key={product.id} src={imageUrl(photoOf(product), 900)} alt="" loading="lazy" onError={showPlaceholder} initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: [0.2, 0.7, 0.2, 1] }}/>
        </AnimatePresence>
      </Link>
    </div>
  </m.div>;
}

function RangeBanner({ products, active }) {
  const words = products[0].name.split(/\s+/).slice(0, 2).join(' ');
  const { unit } = products[0];
  const sameUnit = products.every(product => product.unit === unit) && unit !== 'piece';
  const cover = products[products.length - 1];
  return <div className="banner banner-range">
    <div className="shell banner-inner">
      <m.div className="banner-copy" variants={inTurn} initial="hidden" animate={active ? 'show' : 'hidden'}>
        <Rise as={m.h2}>{words}{sameUnit ? <>, <em>by the {unit}.</em></> : <> <em>in stock.</em></>}</Rise>
        <Rise as={m.ul} className="range-list">{products.map(product => <li key={product.id}><Link to={`/products/${product.id}`}><span>{product.name.split(/\s+/).slice(2).join(' ')}</span><b>{money(product.price)}</b><ArrowRight size={15} aria-hidden="true"/></Link></li>)}</Rise>
        <Rise><Link className="button-dark" to={`/categories/${slugify(cover.category)}`}>See all {cover.category} <ArrowRight size={17}/></Link></Rise>
      </m.div>
      <Link className="banner-photo" to={`/products/${cover.id}`} tabIndex={-1} aria-hidden="true">
        <m.img src={imageUrl(photoOf(cover), 900)} alt="" loading="lazy" onError={showPlaceholder} initial={false} animate={active ? { scale: 1, rotate: 0 } : { scale: 1.15, rotate: -14 }} transition={{ type: 'spring', stiffness: 70, damping: 15 }}/>
      </Link>
    </div>
  </div>;
}

// A banner an administrator wrote in Admin, Banners.
export function OwnBanner({ banner, active, preview = false }) {
  const { title, accent, text, buttonLabel, link, colour, image } = banner;
  const button = { className: colour === 'amber' ? 'button-dark' : 'button-amber', children: <>{buttonLabel} <ArrowRight size={17}/></> };
  return <div className={`banner own-${colour} ${image ? '' : 'has-no-photo'}`}>
    <div className="shell banner-inner">
      <m.div className="banner-copy" variants={inTurn} initial={preview ? false : 'hidden'} animate={active ? 'show' : 'hidden'}>
        <Rise as={m.h2}>{title}{accent && <> <em>{accent}</em></>}</Rise>
        {text && <Rise as={m.p} className="own-text">{text}</Rise>}
        {buttonLabel && link && <Rise>{link.startsWith('/') ? <Link to={link} {...button}/> : <a href={link} target="_blank" rel="noopener noreferrer" {...button}/>}</Rise>}
      </m.div>
      {image && <div className="banner-photo"><m.img src={image.file ? image.url : imageUrl(image.url, 900)} alt="" loading="lazy" onError={showPlaceholder} initial={false} animate={{ scale: active ? 1 : 1.12 }} transition={{ duration: 0.9, ease: [0.2, 0.7, 0.2, 1] }}/></div>}
    </div>
  </div>;
}

// The home page works without these, so a failure simply leaves them out.
function useOwnBanners() {
  const [own, setOwn] = useState(null);
  useEffect(() => { let active = true; api('/banners').then(data => data.items || [], () => []).then(items => active && setOwn(items)); return () => { active = false; }; }, []);
  return own;
}

export default function BannerStage({ items, children }) {
  const own = useOwnBanners();
  const stage = useRef(null);
  const { index, go, trackProps } = usePhotoTrack('home');
  const visible = useInView(stage, { amount: 0.4 });
  const still = useReducedMotion();
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState(false);
  const { coloured, range } = findBanners(items);
  // All banners arrive together, so none slides in front of one already being read.
  const slides = [
    { label: 'Welcome', content: children },
    ...(own || []).map(banner => ({ key: banner._id, label: banner.title, content: active => <OwnBanner banner={banner} active={active}/> })),
    own && coloured && { label: coloured[0].name.split(' — ')[0], content: active => <ColourBanner products={coloured} active={active}/> },
    own && range && { label: range[0].name.split(/\s+/).slice(0, 2).join(' '), content: active => <RangeBanner products={range} active={active}/> },
  ].filter(Boolean);
  const count = slides.length;
  const on = playing && !still;
  const running = on && !held && visible && count > 1;

  useEffect(() => {
    if (!running) return undefined;
    const timer = setTimeout(() => { if (!document.hidden) go((index + 1) % count); }, SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [running, index, count]);

  // Someone using a banner has taken over, so it stops moving on by itself.
  const takeOver = () => setPlaying(false);
  const show = next => { takeOver(); go(next); };
  return <section ref={stage} className="banner-stage" aria-roledescription="carousel" aria-label="Featured" onPointerEnter={event => event.pointerType === 'mouse' && setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={event => event.target.matches(':focus-visible') && setHeld(true)} onBlur={() => setHeld(false)}>
    <div {...trackProps} className="photo-track banner-track" onTouchStart={takeOver} onClick={takeOver}>
      {slides.map((slide, position) => <div className="banner-slide" key={slide.key || slide.label} role="group" aria-roledescription="slide" aria-label={`${position + 1} of ${count}: ${slide.label}`} inert={position !== index}>{typeof slide.content === 'function' ? slide.content(position === index) : slide.content}</div>)}
    </div>
    {count > 1 && <div className="banner-controls shell">
      <div className="banner-tabs">{slides.map((slide, position) => <button type="button" className="banner-tab" key={slide.key || slide.label} aria-label={`Show banner: ${slide.label}`} aria-current={position === index} onClick={() => show(position)}><i>{position === index && <span key={`${index}-${on}`} className={on ? 'is-timed' : ''} style={{ animationDuration: `${SECONDS}s`, animationPlayState: running ? 'running' : 'paused' }}/>}</i></button>)}</div>
      {!still && <button type="button" className="banner-button" aria-label={playing ? 'Stop banners moving' : 'Let banners move'} onClick={() => setPlaying(value => !value)}>{playing ? <Pause size={16}/> : <Play size={16}/>}</button>}
      <button type="button" className="banner-button banner-step" aria-label="Previous banner" disabled={index === 0} onClick={() => show(index - 1)}><ArrowLeft size={18}/></button>
      <button type="button" className="banner-button banner-step" aria-label="Next banner" disabled={index === count - 1} onClick={() => show(index + 1)}><ArrowRight size={18}/></button>
    </div>}
  </section>;
}

// Shows what an order looks like before anyone tries one.
export function OrderChat({ product }) {
  const lines = [
    { from: 'buyer', photo: product && photoOf(product), text: product ? `Hello, I want to order 1 × ${product.name}, ${money(product.price)}.` : 'Hello, I want to order these products.' },
    { from: 'shop', text: 'Hello! Yes, we have it. Where should we deliver?' },
    { from: 'buyer', text: 'Kimironko. Can I pay when it arrives?' },
    { from: 'shop', text: 'Let’s agree on that and the transport here.' },
  ];
  return <m.div className="order-chat" role="img" aria-label="Example of a WhatsApp order: the buyer sends the product, and the shop replies to agree on delivery and payment." initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.45 }} variants={{ hidden: {}, show: { transition: { staggerChildren: 0.75, delayChildren: 0.15 } } }}>
    <p className="order-chat-title">Example order</p>
    {lines.map(line => <m.div key={line.text} className={`chat-line from-${line.from}`} variants={{ hidden: { opacity: 0, y: 16, scale: 0.92 }, show: { opacity: 1, y: 0, scale: 1 } }} style={{ originX: line.from === 'buyer' ? 1 : 0, originY: 1 }}>
      {line.photo && <img src={imageUrl(line.photo, 280)} alt="" loading="lazy" onError={showPlaceholder}/>}{line.text}
    </m.div>)}
  </m.div>;
}
