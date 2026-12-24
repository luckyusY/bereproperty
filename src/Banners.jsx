import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import { useInView, useReducedMotion } from 'motion/react';
import * as m from 'motion/react-m';
import { api } from './api.js';
import { photoOf, showPlaceholder, usePhotoTrack } from './components.jsx';
import { imageUrl, money } from './data.js';
import Countdown from './festive/Countdown.jsx';
import Fireworks from './festive/Fireworks.jsx';
import { useStill } from './festive/still.js';
import { lightsOn, useOccasion } from './festive/calendar.js';
import { siblingsOf } from './shapes.js';

const SceneLights = lazy(() => import('./festive/SceneLights.jsx'));

const SECONDS = 7;
const enter = { hidden: { opacity: 0, y: 22 }, show: { opacity: 1, y: 0 } };
const inTurn = { hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } } };

const isPhoto = (product, name) => Boolean(photoOf(product)?.includes(name));

// Each picture shows a real product cut from the shop's own photo, so it is only used while that product can be bought. Prices are always the live ones.
// "tags" says where the price sits on the picture: shares of its width and height. "plain" words need no product, so they are always true.
// Greetings show from the first date until the second, in Kigali time, and then leave by themselves.
const scenes = [
  { key: 'christmas', dates: ['2026-12-01', '2026-12-27'], title: 'Merry Christmas', accent: 'Noheli nziza', tags: [['sofa-blue', 0.6, 0.9]], button: 'Choose a gift', to: () => '/shop',
    text: ({ from }) => `A gift for your home? Sofas from ${from}. Order on WhatsApp, no account needed.`, sky: { stars: [[0.497, 0.256], [0.88, 0.18], [0.944, 0.243], [0.564, 0.317]], lights: true } },
  { key: 'newyear', dates: ['2026-12-20', '2027-01-08'], title: 'Happy New Year', accent: 'Umwaka mushya muhire', tags: [['h2d6c8agjtrdzlhufsoj', 0.66, 0.87, '5/8 inch copper roll']], plain: true, button: 'See all products', to: () => '/shop',
    text: () => 'Start 2027 with something new for your home or your work. Order from shops in Kigali on WhatsApp.', sky: { stars: [[0.5, 0.12], [0.56, 0.36], [0.68, 0.08], [0.72, 0.3], [0.88, 0.1], [0.93, 0.5], [0.46, 0.3], [0.985, 0.16]], show: { area: [0.06, 0.94, 0.12, 0.62], ground: 0.98, size: 0.34, pace: 0.95 } }, countdown: [Date.parse('2027-01-01T00:00+02:00'), '2027 starts in'] },
  { key: 'living', title: 'Furnish your home.', accent: 'Message the shop.', tags: [['sofa-blue', 0.6, 0.9]], button: 'See the sofas', to: () => '/shop?q=sofa',
    text: ({ count, from }) => count > 1 ? `Sofas in ${count} colours, from ${from}. Order on WhatsApp, no account needed.` : `Sofas from ${from}. Order on WhatsApp, no account needed.` },
  { key: 'bedroom', title: 'A new bed', accent: 'for your room.', tags: [['bed-upholstered', 0.86, 0.88]], button: 'See this bed', to: product => `/products/${product.id}`,
    text: ({ product }) => `${product.name}. See how big it is before you order.` },
  { key: 'copper', title: 'Copper pipe', accent: 'by the roll.', tags: [['fjr4mwglbovwt20yuppg', 0.562, 0.8, '1/2 inch'], ['h2d6c8agjtrdzlhufsoj', 0.722, 0.59, '5/8 inch'], ['yd6otujknmtesd5wudwg', 0.893, 0.86, '3/4 inch']], button: 'Choose your size', to: () => '/shop?q=copper+pipe',
    text: ({ count, from }) => `For air conditioning and fridges. ${count > 1 ? `${count} sizes in stock, from` : 'From'} ${from}.` },
  { key: 'office', title: 'Your next desk,', accent: 'seen from every side.', tags: [['office-table', 0.84, 0.88]], button: 'Turn it in 3D', to: product => `/products/${product.id}?view=3d`,
    text: ({ product }) => `${product.name} with three drawers. Turn it and check it fits.` },
  { key: 'shop', title: 'Open your shop', accent: 'on your phone.', tags: [], plain: true, button: 'Start selling', to: () => '/sign-up?role=seller',
    text: () => 'Add photos and prices. Buyers order from you on WhatsApp.' },
];
const onPhone = x => (x * 1800 - 648) / 1152;
const place = (x, y) => ({ '--x': `${x * 100}%`, '--px': `${onPhone(x) * 100}%`, '--y': `${y * 100}%` });
const inSeason = ({ dates }) => { const now = Date.now(); return !dates || (now >= Date.parse(`${dates[0]}T00:00+02:00`) && now < Date.parse(`${dates[1]}T00:00+02:00`)); };

function useScenes(items, loading) {
  const [season] = useState(() => scenes.filter(inSeason));
  if (loading) return season.slice(0, 1).map(scene => ({ scene, tags: [] }));
  const ready = items.filter(item => item.stock > 0);
  return season.map(scene => {
    const tags = scene.tags.map(([name, x, y, label]) => ({ product: ready.find(item => isPhoto(item, name)), x, y, label })).filter(tag => tag.product);
    if (tags.length < scene.tags.length || !tags.length) return scene.plain ? { scene, tags: [] } : null;
    const { product } = tags[0];
    const range = (siblingsOf(product, items)?.items || [{ item: product }]).map(({ item }) => item).filter(item => item.stock > 0);
    return { scene, tags, facts: { product, count: range.length, from: money(Math.min(...range.map(item => item.price))) } };
  }).filter(Boolean);
}

const Rise = ({ as: Tag = m.div, ...props }) => <Tag variants={enter} {...props}/>;

// What moves over a greeting: stars, a string of lights that switch on and off, or a firework show. It rests while the banner is out of sight, and when movement is switched off.
function Sky({ stars, lights, show, moving }) {
  return <div className="scene-sky" data-moving={moving || undefined} aria-hidden="true">
    {stars.map(([x, y], index) => <i key={`${x}-${y}`} style={{ ...place(x, y), '--wait': `${(index * 0.73) % 2.9}s` }}/>)}
    {lights && <Suspense fallback={null}><SceneLights/></Suspense>}
    {show && <Fireworks className="scene-show" running={moving} {...show}/>}
  </div>;
}

function SceneBanner({ scene, tags, facts, active, first, moving }) {
  const { key, title, accent, text, button, to, plain, sky, countdown } = scene;
  const words = <Rise as={m.p}>{facts || plain ? text(facts || {}) : 'Order from shops in Kigali on WhatsApp, no account needed.'}</Rise>;
  return <div className={`scene scene-${key}`}>
    <div className="scene-art"><m.picture className="scene-picture" initial={false} animate={{ scale: active ? 1 : 1.06 }} transition={{ duration: 1.4, ease: [0.2, 0.7, 0.2, 1] }}>
      <source media="(max-width: 760px)" srcSet={`/banners/${key}-phone.webp`}/>
      <img src={`/banners/${key}.webp`} alt="" width="1800" height="720" loading={first ? undefined : 'lazy'} fetchPriority={first ? 'high' : undefined}/>
    </m.picture>
    {sky && <Sky {...sky} moving={active && moving}/>}
    {tags.map(({ product, x, y, label }, index) => <Link key={product.id} className="scene-price" to={`/products/${product.id}`} style={{ ...place(x, y), '--wait': `${0.35 + index * 0.14}s` }} data-shown={active || undefined}><b>{money(product.price)}</b>{label && <small>{label}</small>}<span className="visually-hidden">{product.name}</span></Link>)}</div>
    <m.div className="scene-copy" variants={inTurn} initial={first ? false : 'hidden'} animate={active ? 'show' : 'hidden'}>
      <Rise as={m.h2}>{title} <em>{accent}</em></Rise>
      {countdown ? <Countdown to={countdown[0]} label={countdown[1]} after={words}/> : words}
      <Rise><Link className="button-dark" to={to(facts?.product)}>{button} <ArrowRight size={17}/></Link></Rise>
    </m.div>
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

export default function BannerStage({ items, loading }) {
  const own = useOwnBanners();
  const stage = useRef(null);
  const { index, go, trackProps } = usePhotoTrack('home');
  const visible = useInView(stage, { amount: 0.4 });
  const calm = useReducedMotion();
  const [still, setStill] = useStill();
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState(false);
  const pictures = useScenes(items, loading).map(({ scene, ...rest }, position) => ({ key: scene.key, label: scene.title, content: active => <SceneBanner scene={scene} {...rest} active={active} first={!position} moving={!calm && !still && visible}/> }));
  // All banners arrive together, so none slides in front of one already being read.
  const slides = [
    pictures[0],
    ...(own || []).map(banner => ({ key: banner._id, label: banner.title, content: active => <OwnBanner banner={banner} active={active}/> })),
    ...pictures.slice(1),
  ].filter(Boolean);
  const count = slides.length;
  // On holidays the lights and fireworks go on after someone picks a banner by hand, so the button still offers to stop them.
  const festive = lightsOn(useOccasion());
  const on = !calm && !still && (playing || festive);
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
      {!calm && <button type="button" className="banner-button" aria-label={on ? 'Stop everything moving' : 'Let banners move'} onClick={() => { setPlaying(!on); setStill(on); }}>{on ? <Pause size={16}/> : <Play size={16}/>}</button>}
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
