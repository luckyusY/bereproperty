import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Box, MapPin, MessageCircle, Store, Truck, UserRound, Wallet } from 'lucide-react';
import * as m from 'motion/react-m';
import BannerStage, { OrderChat } from './Banners.jsx';
import { riseIn } from './motion.jsx';
import { byCategory, groupBy, LoadFailed, photoOf, ProductCard, ProductSkeletons, showPlaceholder, useMarket } from './components.jsx';
import AdSlot from './ads/AdSlot.jsx';
import { imageUrl, slugify, supportPhone, whatsappUrl } from './data.js';
import { familyOf, spread } from './shapes.js';
import { Verified } from './Verified.jsx';
import Woman from './Woman.jsx';

const MotionLink = m.create(Link);
const storeOf = product => product.store || product.seller || {};
const storeSlug = product => { const store = storeOf(product); return store.slug || slugify(store.name || ''); };
const showHow = () => window.dispatchEvent(new Event('bere-show-me'));

// Picture shortcuts. One shows only while a shop has that kind in stock.
const kinds = [
  ['sofa', 'Sofas', /\bsofa|\bcouch/i], ['bed', 'Beds', /\bbed\b/i], ['wardrobe', 'Wardrobes', /\bwardrobe/i], ['table', 'Desks and tables', /\b(table|desk)\b/i],
  ['tv', 'TV stands', /\btv\b/i, 'tv stand'], ['cabinet', 'Cabinets', /\bcabinet/i], ['pipe', 'Copper pipe', /\bcopper pipe/i, 'copper pipe'],
];

function Kinds({ items, loading }) {
  const ready = items.filter(item => item.stock > 0);
  const shown = kinds.filter(([, , words]) => ready.some(item => words.test(item.name)));
  // Whatever the pictures above do not cover still gets a tile, with a photo from a shop.
  const rest = byCategory(ready.filter(item => !kinds.some(([, , words]) => words.test(item.name)) && photoOf(item))).slice(0, 7 - Math.min(7, shown.length));
  if (loading) return <div className="kinds" aria-hidden="true">{kinds.map(([key]) => <span className="kind is-loading" key={key}><i className="bone"/></span>)}</div>;
  if (!shown.length && !rest.length) return null;
  return <nav className="kinds" aria-label="Shop by kind">
    {shown.map(([key, label, , query]) => <Link className={`kind kind-${key}`} to={`/shop?q=${encodeURIComponent(query || key)}`} key={key}><i><img src={`/kinds/${key}.webp`} alt="" width="320" height="260"/></i><b>{label}</b></Link>)}
    {rest.map(([name, products]) => <Link className="kind is-photo" to={`/categories/${slugify(name)}`} key={name}><i><img src={imageUrl(photoOf(products[0]), 320)} alt="" loading="lazy" onError={showPlaceholder}/></i><b>{name}</b></Link>)}
  </nav>;
}

function Shelf({ title, note, to, tone, items, loading, count = 6, ask }) {
  return <section className={`shell shelf tone-${tone}`}>
    <header><h2>{title}</h2>{note && <p>{note}</p>}<Link to={to}>See all <ArrowRight size={16}/></Link></header>
    <div className="shelf-row">
      {loading ? <ProductSkeletons count={count}/> : items.slice(0, count).map(product => <ProductCard key={product.id} product={product}/>)}
      {!loading && ask && items.length % 6 !== 0 && <a className="shelf-ask" href={whatsappUrl(supportPhone, `Hello BereProperty, I am looking for: ${title}. `)} target="_blank" rel="noopener noreferrer"><MessageCircle size={26}/><b>{ask}</b><span>Ask us on WhatsApp</span></a>}
    </div>
  </section>;
}

export default function HomePage() {
  const { items, loading, failed } = useMarket();
  const available = items.filter(item => item.stock > 0);
  // One card for each product, however many sizes or colours it has.
  const seen = new Set();
  const newest = spread(available).filter(item => { const family = familyOf(item); return !seen.has(family) && seen.add(family); });
  const shelves = byCategory(items).filter(([, products]) => products.length >= 3).slice(0, 4);
  const shops = [...groupBy(items, storeSlug)].sort((a, b) => Boolean(storeOf(b[1][0]).verified) - Boolean(storeOf(a[1][0]).verified)).slice(0, 6);

  return <div className="home">
    <h1 className="visually-hidden">BereProperty: furniture and building supplies from shops in Kigali</h1>
    <div className="shell hero">
      <BannerStage items={items} loading={loading}/>
      <Kinds items={items} loading={loading}/>
      <aside className="hero-side">
        <div className="side-guide"><Woman pose="wave"/><div><h2>First time here?</h2><p>Buying takes 3 steps. No account needed.</p><button type="button" className="button-amber" onClick={showHow}>Show me how</button></div></div>
        <div className="side-ask"><h2>Can’t find it?</h2><p>Tell us what you need and we will ask the shops.</p><a className="button-whatsapp" href={whatsappUrl(supportPhone, 'Hello BereProperty, I am looking for: ')} target="_blank" rel="noopener noreferrer"><MessageCircle size={17}/> Ask on WhatsApp</a></div>
      </aside>
    </div>

    {failed ? <section className="shell home-section"><LoadFailed/></section> : <Shelf title="New products" to="/shop?sort=newest" tone="amber" items={newest} loading={loading} count={newest.length >= 12 ? 12 : 6}/>}
    <AdSlot place="home1" count={2} className="shell"/>

    <ul className="shell facts">
      <li><UserRound/><span><b>No account needed</b>Order as a guest</span></li>
      <li><Wallet/><span><b>Pay the shop</b>Nothing is charged here</span></li>
      <li><Box/><span><b>See it in 3D</b>Turn it and check the size</span></li>
      <li><Truck/><span><b>Delivery</b>Agree it with the shop</span></li>
    </ul>

    {shelves.map(([name, products], index) => <React.Fragment key={name}><Shelf title={name} to={`/categories/${slugify(name)}`} tone={['forest', 'teal', 'clay', 'forest'][index]} items={spread(products)} count={12} ask="Another size or model?"/>{index === 0 && <AdSlot place="home2" count={2} className="shell"/>}</React.Fragment>)}

    {shops.length > 0 && <section className="shell shelf tone-plain">
      <header><h2>Shops selling now</h2></header>
      <div className="shop-row">{shops.map(([slug, products], index) => {
        const shop = storeOf(products[0]);
        return <MotionLink {...riseIn(index)} className="shop-card" to={`/stores/${slug}`} key={slug}>
          <span className="shop-photos">{products.filter(photoOf).slice(0, 3).map(product => <img key={product.id} src={imageUrl(photoOf(product), 280)} alt="" loading="lazy" onError={showPlaceholder}/>)}</span>
          <span className="shop-info"><b>{shop.name}</b>{shop.verified && <Verified/>}<small><MapPin size={13} aria-hidden="true"/>{[shop.district, shop.province].filter(Boolean).join(', ') || 'Rwanda'}</small></span>
          <span className="shop-go">Visit shop <ArrowRight size={15} aria-hidden="true"/></span>
        </MotionLink>;
      })}</div>
    </section>}
    <AdSlot place="home3" className="shell"/>

    <section className="shell home-section">
      <div className="home-heading"><h2>How ordering works</h2></div>
      <div className="order-guide"><OrderChat product={newest.find(item => item.front) || newest[0]}/><ol className="order-steps">
        <li><b>Choose your products</b><p>Compare price, size and stock, then add what you need to your basket.</p></li>
        <li><b>Order on WhatsApp</b><p>One tap sends your list to the shop. No account needed. You can also call.</p></li>
        <li><b>Agree on delivery and payment</b><p>The shop confirms stock, transport and how to pay. Nothing is charged on this site.</p></li>
      </ol></div>
    </section>

    <section className="shell sell-band"><m.div {...riseIn()} className="sell-band-inner">
      <h2>Have stock to sell?</h2><p>Open a shop, add your products with photos, and buyers order from you on WhatsApp. Ask for the verified badge so buyers trust you.</p>
      <Link className="button-dark" to="/sign-up?role=seller"><Store size={17}/> Open your shop</Link>
    </m.div></section>
  </div>;
}
