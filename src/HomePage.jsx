import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, MapPin, MessageCircle, ShoppingBag, Store } from 'lucide-react';
import * as m from 'motion/react-m';
import BannerStage, { OrderChat } from './Banners.jsx';
import { flyToBasket, riseIn } from './motion.jsx';
import { useCart } from './contexts.jsx';
import { byCategory, groupBy, LoadFailed, photoOf, ProductCard, ProductSkeletons, showPlaceholder, useMarket } from './components.jsx';
import { imageUrl, isLow, money, slugify, supportPhone, whatsappUrl } from './data.js';

const MotionLink = m.create(Link);
const storeOf = product => product.store || product.seller || {};
const storeSlug = product => { const store = storeOf(product); return store.slug || slugify(store.name || ''); };
const countOf = count => `${count} ${count === 1 ? 'product' : 'products'}`;

// Take one item from each shop in turn, so a shop that has just added many products does not fill the page.
function mixShops(items) {
  const queues = [...groupBy(items, storeSlug).values()].map(group => [...group]);
  const mixed = [];
  while (queues.some(queue => queue.length)) queues.forEach(queue => queue.length && mixed.push(queue.shift()));
  return mixed;
}

function HeroPhoto({ product, large }) {
  return <Link className="yard-photo" to={`/products/${product.id}`}>
    <img src={imageUrl(photoOf(product), large ? 900 : 480)} alt={product.name} style={{ objectPosition: product.imageFocus || undefined }} onError={showPlaceholder} fetchPriority={large ? 'high' : undefined}/>
    <span className="price-tag"><b>{money(product.price)}</b><small>{product.name}</small></span>
  </Link>;
}

// The one product closest to selling out gets the only box on the page.
function LastOnes({ product }) {
  const { add, items } = useCart();
  const added = items.some(item => String(item.product.id) === String(product.id));
  const shop = storeOf(product);
  return <m.section {...riseIn()} className="shell last-ones" aria-label={`Only ${product.stock} left: ${product.name}`}>
    <Link className="last-photo" to={`/products/${product.id}`} tabIndex={-1} aria-hidden="true"><img src={imageUrl(photoOf(product), 900)} alt="" loading="lazy" style={{ objectPosition: product.imageFocus || undefined }} onError={showPlaceholder}/></Link>
    <div>
      <p className="last-count">Only {product.stock} left</p>
      <h2><Link to={`/products/${product.id}`}>{product.name}</Link></h2>
      <p className="last-price">{money(product.price)}</p>
      <p className="last-shop">{shop.name}, {shop.district || shop.province || 'Rwanda'}</p>
      {added ? <Link className="button-amber" to="/cart"><Check size={18}/> In your basket. Order now</Link> : <button className="button-amber" onClick={event => { flyToBasket(event.currentTarget.closest('.last-ones').querySelector('img')); add(product); }}><ShoppingBag size={18}/> Add to basket</button>}
    </div>
  </m.section>;
}

export default function HomePage() {
  const { items, complete, loading, failed } = useMarket();
  const available = items.filter(item => item.stock > 0);
  const last = available.filter(item => isLow(item) && photoOf(item)).sort((a, b) => a.stock - b.stock)[0];
  const mixed = mixShops((available.length ? available : items).filter(item => item !== last));
  const heroItems = mixed.filter(photoOf).slice(0, 3).reverse();
  const stocked = byCategory(items);
  const shops = [...groupBy(items, storeSlug)].slice(0, 6);

  return <>
    <BannerStage items={items}><div className="yard">
      <div className="shell yard-inner">
        <div className="yard-copy">
          <h1>See the price. <em>Message the shop.</em></h1>
          <p>Sofas, beds, wardrobes and copper pipe from shops in Kigali. Order on WhatsApp.</p>
          <div className="yard-actions">
            <Link className="button-amber" to="/shop">Browse products <ArrowRight size={17}/></Link>
            <Link className="yard-sell" to="/sign-up?role=seller">Open a shop</Link>
          </div>
        </div>
        {!failed && <div className={`yard-photos count-${loading ? 3 : heroItems.length}`} aria-busy={loading}>
          {loading ? [0, 1, 2].map(index => <span className="yard-photo is-loading" key={index}/>) : heroItems.map((product, index) => <HeroPhoto key={product.id} product={product} large={index === 0}/>)}
        </div>}
      </div>
    </div></BannerStage>

    {last && <LastOnes product={last}/>}

    <section className="shell home-section">
      <div className="home-heading"><h2>New products</h2><Link to="/shop" className="text-link">See all products <ArrowRight size={15}/></Link></div>
      {failed ? <LoadFailed/> : <div className="products-grid">{loading ? <ProductSkeletons count={8}/> : mixed.slice(0, 8).map((product, index) => <ProductCard key={product.id} product={product} rise={index}/>)}</div>}
    </section>

    <section className="shell home-section">
      <div className="home-heading"><h2>Shop by category</h2></div>
      {stocked.length > 0 && <div className="stocked-categories">{stocked.slice(0, 6).map(([name, products], index) => {
        const cover = products.find(photoOf);
        return <MotionLink {...riseIn(index)} className="stocked-category" to={`/categories/${slugify(name)}`} key={name}>
          <img src={imageUrl(cover && photoOf(cover), 640)} alt="" loading="lazy" style={{ objectPosition: cover?.imageFocus || undefined }} onError={showPlaceholder}/>
          <span><b>{name}</b><small>{complete ? countOf(products.length) : 'See products'}</small></span><ArrowRight size={18} aria-hidden="true"/>
        </MotionLink>;
      })}</div>}
      <div className="ask-us">
        <p><b>Can’t find it?</b> Tell us what you need and we will ask the shops.</p>
        <a className="button-outline" href={whatsappUrl(supportPhone, 'Hello BereProperty, I am looking for: ')} target="_blank" rel="noopener noreferrer"><MessageCircle size={17}/> Ask on WhatsApp</a>
      </div>
    </section>

    {shops.length > 0 && <section className="home-shops"><div className="shell">
      <div className="home-heading"><h2>Shops selling now</h2></div>
      <div className="shop-row">{shops.map(([slug, products], index) => {
        const shop = storeOf(products[0]);
        return <MotionLink {...riseIn(index)} className="shop-card" to={`/stores/${slug}`} key={slug}>
          <span className="shop-photos">{products.filter(photoOf).slice(0, 3).map(product => <img key={product.id} src={imageUrl(photoOf(product), 280)} alt="" loading="lazy" onError={showPlaceholder}/>)}</span>
          <span className="shop-info"><b>{shop.name}</b><small><MapPin size={13} aria-hidden="true"/>{[shop.district, shop.province].filter(Boolean).join(', ') || 'Rwanda'}</small></span>
          <span className="shop-go">Visit shop <ArrowRight size={15} aria-hidden="true"/></span>
        </MotionLink>;
      })}</div>
    </div></section>}

    <section className="shell home-section">
      <div className="home-heading"><h2>How ordering works</h2></div>
      <div className="order-guide"><OrderChat product={heroItems[0]}/><ol className="order-steps">
        <li><b>Choose your products</b><p>Compare price, size and stock, then add what you need to your basket.</p></li>
        <li><b>Order on WhatsApp</b><p>One tap sends your list to the shop. No account needed. You can also call.</p></li>
        <li><b>Agree on delivery and payment</b><p>The shop confirms stock, transport and how to pay. Nothing is charged on this site.</p></li>
      </ol></div>
      <button type="button" className="button-outline show-me" onClick={() => window.dispatchEvent(new Event('bere-show-me'))}>Show me how <ArrowRight size={16}/></button>
    </section>

    <section className="sell-band"><m.div {...riseIn()} className="shell sell-band-inner">
      <div><h2>Have stock to sell?</h2><p>Open a shop, add your products with photos, and buyers order from you on WhatsApp.</p></div>
      <Link className="button-amber" to="/sign-up?role=seller"><Store size={17}/> Open your shop</Link>
    </m.div></section>
  </>;
}
