import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, CheckCheck, MapPin, MessageCircle, Minus, Phone, Plus, Store, Trash2 } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import AdSlot from './ads/AdSlot.jsx';
import { groupBy, photoOf, showPlaceholder, useMarket } from './components.jsx';
import { useAuth, useCart } from './contexts.jsx';
import { BuyingSteps } from './Guide.jsx';
import { noteOrder } from './guide.js';
import { districts, imageUrl, isLow, money, slugify, supportPhone, telUrl, whatsappUrl } from './data.js';
import { spread } from './shapes.js';
import { Verified } from './Verified.jsx';
import './basket.css';

const shopOf = product => product.store?.name ? product.store : product.seller || {};
const shopKey = item => shopOf(item.product).slug || slugify(shopOf(item.product).name || 'shop');
const totalOf = items => items.reduce((sum, { product, quantity }) => sum + product.price * quantity, 0);
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
const DISTRICT = 'bereproperty-district';
const remembered = () => { try { return localStorage.getItem(DISTRICT) || ''; } catch { return ''; } };

// The order, exactly as the shop receives it. What a buyer adds becomes one more sentence.
export function orderParts(shop, items, { district = '', wishes = [], note = '' } = {}) {
  return {
    hello: `Hello ${shop.name || 'there'}, I’d like to order from BereProperty:`,
    lines: items.map(({ product, quantity }) => ({ id: product.id, text: `• ${quantity} × ${product.name} (${money(product.price)} / ${product.unit})`, link: `${window.location.origin}/products/${product.id}` })),
    total: `Total: ${money(totalOf(items))}`,
    extra: [district && `Delivery to ${district}. How much is it, and when can it come?`, ...wishes, note.trim()].filter(Boolean),
    close: district ? 'Please confirm stock and how to pay.' : 'Please confirm stock, delivery and how to pay.',
  };
}
export const orderText = ({ hello, lines, total, extra, close }) => [hello, lines.map(line => `${line.text}\n  ${line.link}`).join('\n'), total, extra.join('\n'), close].filter(Boolean).join('\n\n');
const COLLECT = 'I can collect it myself.';
const wishes = ['What is your best price?', COLLECT, 'I want to see it before I pay.', 'Please send me more photos.'];

// Photo prints on a mat. Each has its own small angle, the same every time.
const angle = (id, index) => ((String(id).charCodeAt(String(id).length - 1) + index * 5) % 9) - 4;
const Print = ({ product, index, children, ...props }) => <m.li layout={false} initial={{ opacity: 0, y: -46, scale: 1.14, rotate: angle(product.id, index) - 7 }} animate={{ opacity: 1, y: 0, scale: 1, rotate: angle(product.id, index) }} exit={{ opacity: 0, y: 70, scale: 0.8, rotate: angle(product.id, index) + 14, transition: { duration: 0.28 } }} transition={{ type: 'spring', stiffness: 260, damping: 20, delay: Math.min(index, 8) * 0.07 }} {...props}><img src={imageUrl(photoOf(product), 420)} alt="" onError={showPlaceholder}/>{children}</m.li>;

function Mat({ items }) {
  const show = id => { const line = document.getElementById(`line-${id}`); line?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); line?.animate?.([{ backgroundColor: '#f3e6cd' }, { backgroundColor: '#f3e6cd00' }], { duration: 1600, delay: 350, fill: 'backwards' }); };
  return <ul className="mat-prints" aria-label="Photos of what is in your basket"><AnimatePresence initial>{items.map(({ product, quantity }, index) => <Print key={product.id} product={product} index={index}><button type="button" onClick={() => show(product.id)} aria-label={`${quantity} × ${product.name}. Go to it in the list`}><span>{quantity} ×</span> {product.name}</button></Print>)}</AnimatePresence></ul>;
}

// Nothing in it yet: products lie on the mat, and one tap puts them in.
function EmptyBasket({ notice }) {
  const { items: market } = useMarket(), { add } = useCart(), wide = matchMedia('(min-width: 761px)').matches;
  const offers = spread(market.filter(item => item.stock > 0 && photoOf(item))).slice(0, wide ? 5 : 4);
  return <div className="basket-page"><section className="mat is-empty"><div className="shell">
    {notice}<div className="mat-words"><h1>Your basket is empty</h1><p>{offers.length ? 'Tap a product to put it in, or look at all of them.' : 'Add products from any shop, then order them all from here.'}</p><Link className="button-dark" to="/shop">See all products <ArrowRight size={16}/></Link></div>
    {offers.length > 0 && <ul className="mat-prints">{offers.map((product, index) => <Print key={product.id} product={product} index={index}><button type="button" onClick={() => add(product)} aria-label={`Put ${product.name} in the basket`}><b>{money(product.price)}</b> {product.name}<i><Plus size={18}/></i></button></Print>)}</ul>}
  </div></section><div className="shell"><AdSlot place="basket" count={2} avoid={offers}/></div></div>;
}

function Line({ item: { product, quantity } }) {
  const cart = useCart();
  return <m.article className="slip-line" id={`line-${product.id}`} exit={{ opacity: 0, x: -40, transition: { duration: 0.2 } }}>
    <Link to={`/products/${product.id}`} tabIndex={-1} aria-hidden="true"><img src={imageUrl(photoOf(product), 280)} alt="" onError={showPlaceholder}/></Link>
    <div><Link to={`/products/${product.id}`}>{product.name}</Link><small>{money(product.price)} / {product.unit}</small>{isLow(product) ? <small className="is-low">Only {product.stock} left</small> : quantity >= product.stock && <small>All {product.stock} in stock</small>}</div>
    <b>{money(product.price * quantity)}</b>
    <div className="slip-tools"><div className="quantity-stepper">
      <button aria-label={`One less ${product.name}`} disabled={quantity <= 1} onClick={() => cart.setQuantity(product.id, quantity - 1)}><Minus size={16}/></button>
      <input aria-label={`Quantity of ${product.name}`} type="number" inputMode="numeric" min="1" max={product.stock} value={quantity} onChange={event => cart.setQuantity(product.id, Math.max(1, Math.floor(Number(event.target.value)) || 1))}/>
      <button aria-label={`One more ${product.name}`} disabled={quantity >= product.stock} onClick={() => cart.setQuantity(product.id, quantity + 1)}><Plus size={16}/></button>
    </div><button className="basket-remove" onClick={() => cart.remove(product.id)} aria-label={`Remove ${product.name}`}><Trash2 size={16}/>Remove</button></div>
  </m.article>;
}

// What a buyer often wants to say too. Each choice becomes a sentence in the message.
function Extras({ extras, setExtras }) {
  // Collecting it and having it delivered cannot both be true.
  const flip = wish => setExtras(own => own.wishes.includes(wish) ? { ...own, wishes: own.wishes.filter(item => item !== wish) } : { ...own, district: wish === COLLECT ? '' : own.district, wishes: [...own.wishes, wish] });
  const choose = event => { const district = event.target.value; setExtras(own => ({ ...own, district, wishes: district ? own.wishes.filter(item => item !== COLLECT) : own.wishes })); try { localStorage.setItem(DISTRICT, district); } catch {} };
  return <div className="slip-extras"><h3>Add to your message</h3>
    <label className="slip-place"><MapPin size={19} aria-hidden="true"/><select aria-label="Ask the delivery price to your district" value={extras.district} onChange={choose}><option value="">Ask the delivery price to…</option>{Object.entries(districts).map(([province, names]) => <optgroup key={province} label={province}>{names.map(name => <option key={name}>{name}</option>)}</optgroup>)}</select></label>
    <input aria-label="Write something else" maxLength="200" placeholder="Write something else" value={extras.note} onChange={event => { const note = event.target.value; setExtras(own => ({ ...own, note })); }}/>
    <div>{wishes.map(wish => <button key={wish} type="button" aria-pressed={extras.wishes.includes(wish)} onClick={() => flip(wish)}>{extras.wishes.includes(wish) ? <Check size={15} aria-hidden="true"/> : <Plus size={15} aria-hidden="true"/>}{wish}</button>)}</div>
  </div>;
}

// The message to the shop, written while the buyer chooses. What just changed lights up.
function Chat({ shop, items, extras, url }) {
  const parts = orderParts(shop, items, extras), body = useRef(null), before = useRef(null);
  const now = [...parts.lines.map(line => line.text), parts.total, ...parts.extra];
  useEffect(() => {
    if (before.current) body.current?.querySelectorAll('[data-part]').forEach(part => { if (!before.current.includes(part.dataset.part)) part.animate?.([{ backgroundColor: '#8fe07a' }, { backgroundColor: '#8fe07a00' }], { duration: 1500, easing: 'ease-in' }); });
    before.current = now;
  }, [now.join('|')]);
  return <section className="talk" aria-label={`Your message to ${shop.name || 'the shop'}`}>
    <header><span>{(shop.name || 'S').charAt(0).toUpperCase()}</span><div><b>{shop.name || 'Local shop'}</b><small>This is what the shop receives</small></div>{shop.phone && <a href={telUrl(shop.phone)} aria-label={`Call ${shop.name || 'the shop'}`}><Phone size={20}/></a>}</header>
    <div className="talk-wall"><div className="talk-words" ref={body}>
      <p>{parts.hello}</p>
      <p>{parts.lines.map(line => <React.Fragment key={line.id}><span data-part={line.text}>{line.text}</span><u>{line.link.replace(/^https?:\/\/(www\.)?/, '')}</u></React.Fragment>)}</p>
      <p><b data-part={parts.total}>{parts.total}</b></p>
      {parts.extra.length > 0 && <p>{parts.extra.map(text => <span key={text} data-part={text}>{text}</span>)}</p>}
      <p>{parts.close}</p><CheckCheck size={17} aria-hidden="true"/>
    </div></div>
    <a className="button-whatsapp" href={url} target="_blank" rel="noopener noreferrer" onClick={() => noteOrder({ shop, items, url })}><MessageCircle size={20}/> Order on WhatsApp</a>
  </section>;
}

function ShopOrder({ items, extras, setExtras, url, shop }) {
  return <section className="basket-shop shop-order" aria-label={shop.name}>
    <div className="slip">
      <header><Link to={`/stores/${shopKey(items[0])}`}><Store size={19} aria-hidden="true"/><b>{shop.name || 'Local shop'}</b></Link>{shop.verified && <Verified/>}<small>{shop.district || shop.province || 'Rwanda'}</small></header>
      <AnimatePresence initial={false}>{items.map(item => <Line key={item.product.id} item={item}/>)}</AnimatePresence>
      <Extras extras={extras} setExtras={setExtras}/>
      <footer><span>Total for this shop</span><b>{money(totalOf(items))}</b><small>Delivery is not in this price. The shop confirms stock when you order.</small></footer>
    </div>
    <Chat shop={shop} items={items} extras={extras} url={url}/>
  </section>;
}

// On a phone the order button starts below the screen, so a copy waits at the bottom until the real one is in view.
function OrderBar({ shop, items, url }) {
  const [hidden, setHidden] = useState(true);
  useEffect(() => {
    const button = document.querySelector('.basket-shop .button-whatsapp');
    if (!button) return undefined;
    const observer = new IntersectionObserver(([entry]) => setHidden(entry.isIntersecting || entry.boundingClientRect.top < 0));
    observer.observe(button);
    return () => observer.disconnect();
  }, [items.length]);
  return <div className={`mobile-purchase-bar basket-bar ${hidden ? 'is-hidden' : ''}`} inert={hidden}>
    <div className="mobile-purchase-total"><small>{shop.name}</small><b>{money(totalOf(items))}</b></div>
    <a className="button-whatsapp" href={url} target="_blank" rel="noopener noreferrer" onClick={() => noteOrder({ shop, items, url })}><MessageCircle size={18}/> Order on WhatsApp</a>
  </div>;
}

export default function CartPage() {
  const cart = useCart();
  const { user } = useAuth();
  const [notes, setNotes] = useState([]);
  const [extras, setExtras] = useState({});
  const itemIds = cart.items.map(item => item.product.id).join();
  // A basket can wait for days, so read current prices and stock before anything is ordered.
  useEffect(() => { if (itemIds) cart.refresh().then(changes => changes.length && setNotes(current => [...current, ...changes])); }, [itemIds === '']);

  const notice = notes.length > 0 && <div className="basket-notice" role="status">{notes.map(note => <p key={note}>{note}</p>)}</div>;
  if (!cart.items.length) return <EmptyBasket notice={notice}/>;

  const orders = [...groupBy(cart.items, shopKey).entries()].map(([key, items]) => {
    const shop = shopOf(items[0].product), start = { district: remembered(), wishes: [], note: '' }, own = extras[key] || start;
    return { key, items, shop, extras: own, setExtras: change => setExtras(current => ({ ...current, [key]: change(current[key] || start) })), url: whatsappUrl(shop.phone || supportPhone, orderText(orderParts(shop, items, own))) };
  });
  const canRequest = !user || user.role === 'buyer';
  return <div className="basket-page">
    <section className="mat"><div className="shell">
      <div className="mat-words"><h1>Your basket</h1><p><b>{money(cart.subtotal)}</b><span>{plural(cart.count, 'item')} from {plural(orders.length, 'shop')}{orders.length > 1 && '. Each shop gets its own message.'}</span></p><BuyingSteps done={2}/></div>
      <Mat items={cart.items}/>
    </div></section>
    <div className="shell">
      {notice}
      {orders.map(({ key, ...order }) => <ShopOrder key={key} {...order}/>)}
      <div className="basket-foot"><p><b>You pay the shop, not this site.</b> Nothing is charged here.</p>{canRequest && <p>No WhatsApp? <Link to="/checkout">Send the order through your account</Link> and read the answer there.</p>}</div>
      <AdSlot place="basket" count={2} avoid={cart.items.map(item => item.product)}/>
    </div>
    <OrderBar {...orders[0]}/>
  </div>;
}
