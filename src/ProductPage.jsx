import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, MessageCircle, Minus, Phone, Plus, Ruler, Share2, ShieldCheck, ShoppingBag, Star, Store, ZoomIn } from 'lucide-react';
import PhotoZoom from './PhotoZoom.jsx';
import SizeView from './SizeView.jsx';
import { api } from './api.js';
import { flyToBasket } from './motion.jsx';
import { useCart } from './contexts.jsx';
import { noteOrder } from './guide.js';
import { Cube, ProductLabels } from './ProductBadge.jsx';
import { cutOf } from './badges.js';
import { LoadFailed, photoReady, ProductCard, ProductPageSkeleton, seenProducts, showPlaceholder, StageWait, useMarket, usePhotoTrack } from './components.jsx';
import AdSlot from './ads/AdSlot.jsx';
import { imageUrl, isLow, money, slugify, supportPhone, telUrl, whatsappUrl } from './data.js';
import { Verified, VERIFIED_MEANS } from './Verified.jsx';
import { siblingsOf, sizeOf, view3d } from './shapes.js';
import Cloth, { clothOf } from './cloth.jsx';
import OnMat from './OnMat.jsx';
import { AreaCheck, AskShop, FitCheck, measuresOf, soldByArea } from './ItemHelpers.jsx';
import { useTint } from './tint.js';
import './item.css';

const place = store => [store.district, store.province].filter(Boolean).join(', ') || 'Rwanda';
const photosOf = product => (product.images?.length ? product.images.map(image => typeof image === 'string' ? image : image.url) : [product.image]).filter(Boolean);

// A paper tag moves a little when it is touched.
function swing(element) {
  if (!element?.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  element.animate([{ rotate: '0deg' }, { rotate: '-2.4deg' }, { rotate: '1.7deg' }, { rotate: '-1deg' }, { rotate: '.5deg' }, { rotate: '0deg' }], { duration: 1500, easing: 'ease-in-out' });
}

// The 3D code is large, so it is only downloaded when a buyer asks for it.
const loadViewer = () => import('./Product3D.jsx').then(module => module.default);

function Presentation({ product, imageIndex, go, trackProps }) {
  const [params, setParams] = useSearchParams();
  const [Viewer, setViewer] = useState(null);
  const [problem, setProblem] = useState('');
  const view = view3d(product);
  const wanted = Boolean(view) && params.get('view') === '3d';
  // Without a 3D view, the measurements alone still show how big it is.
  const size = sizeOf(product), sized = !view && Boolean(size.w && size.h);
  const [toScale, setToScale] = useState(false);
  const [closer, setCloser] = useState(false);
  const images = photosOf(product);
  const show = in3d => { setProblem(''); setParams(current => { const next = new URLSearchParams(current); in3d ? next.set('view', '3d') : next.delete('view'); return next; }, { replace: true, preventScrollReset: true }); };
  const giveUp = message => { show(false); setProblem(message); };

  useEffect(() => {
    if (!wanted || Viewer) return;
    let active = true;
    loadViewer().then(component => active && setViewer(() => component)).catch(() => active && giveUp('3D did not open. Check your connection and try again.'));
    return () => { active = false; };
  }, [wanted, Viewer]);

  return <div className={`product-gallery ${wanted ? 'is-3d' : ''}`}>
    <div className="stage-frame">
      {(view || sized) && <div className="stage-switch" role="group" aria-label="How to look at it">
        <button type="button" aria-pressed={!wanted && !toScale} onClick={() => { setToScale(false); if (view) show(false); }}>{images.length === 1 ? 'Photo' : 'Photos'}</button>
        {view ? <button type="button" aria-pressed={wanted} onPointerEnter={loadViewer} onClick={() => show(true)}><Cube/>Turn it in 3D</button> : <button type="button" aria-pressed={toScale} onClick={() => setToScale(true)}><Ruler size={18}/>See the size</button>}
      </div>}
      {wanted ? Viewer ? <Viewer name={product.name} view={view} onFail={() => giveUp('3D did not open on this device, so here are the photos.')}/> : <div className="view3d-stage"><StageWait photo={view.photo}/></div> : toScale ? <SizeView size={size} name={product.name}/> : <div className="product-image-stage">
        <div {...trackProps}>{(images.length ? images : ['']).map((image, i) => <div className="photo-slide" key={i} onClick={() => images.length && setCloser(true)}>
          <img className="stage-backdrop" src={imageUrl(image, 220)} alt="" aria-hidden="true" loading={i ? 'lazy' : undefined} onError={showPlaceholder}/>
          <img className="product-main-image" src={imageUrl(image, 1400)} alt={images.length > 1 ? `${product.name}, photo ${i + 1} of ${images.length}` : product.name} draggable={false} loading={i ? 'lazy' : undefined} onLoad={event => { photoReady(event); const { naturalWidth: w, naturalHeight: h, clientWidth: cw, clientHeight: ch } = event.currentTarget, cut = 1 - Math.min(w / h / (cw / ch), cw / ch / (w / h)); event.currentTarget.toggleAttribute('data-fill', cut < 0.3); event.currentTarget.parentElement.toggleAttribute('data-wide', w / h > 1.2); }} onError={showPlaceholder}/>
        </div>)}</div>
        {images.length > 1 && <>
          <button className="detail-gallery-arrow detail-gallery-prev" disabled={imageIndex === 0} onClick={() => go(imageIndex - 1)} aria-label="Previous product photo"><ArrowLeft size={20}/></button>
          <button className="detail-gallery-arrow detail-gallery-next" disabled={imageIndex === images.length - 1} onClick={() => go(imageIndex + 1)} aria-label="Next product photo"><ArrowRight size={20}/></button>
        </>}
        {images.length > 0 && <button type="button" className="look-closer" onClick={() => setCloser(true)}><ZoomIn size={18}/>Look closer</button>}
      </div>}
    </div>
    {closer && <PhotoZoom images={images} start={imageIndex} name={product.name} onClose={() => setCloser(false)}/>}
    {problem && <p className="stage-problem" role="status">{problem}</p>}
    {!wanted && !toScale && images.length > 1 && <div className="gallery-thumbnails" aria-label="Product photos">{images.map((image, i) => <button key={image + i} className={imageIndex === i ? 'active' : ''} onClick={() => go(i)} aria-label={`View photo ${i + 1}`} aria-current={imageIndex === i ? 'true' : undefined}><img src={imageUrl(image, 220)} alt="" loading="lazy"/></button>)}</div>}
  </div>;
}

// The same product in the shop's other sizes or colours, one tap away.
function Options({ product, market }) {
  const range = siblingsOf(product, market);
  if (!range) return null;
  return <div className={`product-options by-${range.by}`}>
    <h2>{range.by === 'colour' ? 'Colour' : 'Size'}</h2>
    <div>{range.items.map(({ item, option }) => {
      const here = String(item.id) === String(product.id);
      return <Link key={item.id} to={`/products/${item.id}`} aria-current={here ? 'true' : undefined} className={item.stock > 0 ? '' : 'is-out'}>
        {range.by === 'colour' && <img src={imageUrl(photosOf(item)[0], 160)} alt="" loading="lazy" onError={showPlaceholder}/>}
        <span><b>{option}</b><small>{item.stock > 0 ? money(item.price) : 'Out of stock'}</small></span>
      </Link>;
    })}</div>
  </div>;
}

export default function ProductPage() {
  const { id } = useParams();
  const [fetched, setProduct] = useState(null);
  const [gone, setGone] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState('');
  const [barHidden, setBarHidden] = useState(true);
  const { items: market } = useMarket();
  // A product seen in a list opens at once with what the list already knew.
  const product = gone ? null : (String(fetched?.id) === id && fetched) || seenProducts.get(id) || market.find(item => String(item.id) === id) || null;
  const { index: imageIndex, go, trackProps } = usePhotoTrack(product?.id);
  const { add, items } = useCart();
  const buyRef = useRef(null), tag = useRef(null);
  const tint = useTint(product && photosOf(product)[0]);

  // The bar at the bottom of a phone screen steps aside while the main button is already in view.
  useEffect(() => {
    if (!buyRef.current) return;
    const targets = [buyRef.current, document.querySelector('.site-footer')].filter(Boolean);
    const seen = new Set();
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => entry.isIntersecting ? seen.add(entry.target) : seen.delete(entry.target));
      setBarHidden(seen.size > 0);
    });
    targets.forEach(target => observer.observe(target));
    return () => observer.disconnect();
  }, [product?.id, loading]);
  useEffect(() => { setQuantity(1); setMessage(''); swing(tag.current); }, [id, !product]);
  useEffect(() => {
    let active = true;
    setLoading(true); setFailed(false); setGone(false);
    api(`/products/${id}`).then(data => active && setProduct(data)).catch(error => { if (active) { setFailed(error.status !== 404); setGone(error.status === 404); } }).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [id, attempt]);
  useEffect(() => { document.title = product ? `${product.name} | BereProperty` : 'BereProperty | Furniture and building supplies in Kigali'; }, [product]);

  if (loading && !product) return <ProductPageSkeleton/>;
  if (failed && !product) return <div className="shell page-empty"><LoadFailed onRetry={() => setAttempt(count => count + 1)}/></div>;
  if (!product) return <OnMat title="This product is no longer sold" text="The shop may have removed it. These you can buy now." avoid={id}><Link className="button-dark" to="/shop">See all products</Link></OnMat>;

  const store = product.seller || product.store || {};
  const shopLink = `/stores/${store.slug || slugify(store.name || 'supplier')}`;
  const inStock = product.stock > 0;
  const others = market.filter(item => String(item.id) !== String(id) && item.stock > 0);
  const related = [...others.filter(item => item.category === product.category), ...others.filter(item => item.category !== product.category)].slice(0, 5);
  const size = sizeOf(product);
  const specs = product.specs?.length ? product.specs : measuresOf(size);
  const orderUrl = whatsappUrl(store.phone, inStock
    ? `Hello ${store.name || 'there'}, I’d like to order ${quantity} × ${product.name} (${money(product.price)} / ${product.unit}). ${window.location.origin}/products/${product.id}`
    : `Hello ${store.name || 'there'}, when will ${product.name} be back in stock? ${window.location.origin}/products/${product.id}`);

  function addToBasket() {
    flyToBasket(document.querySelectorAll('.product-image-stage .product-main-image')[imageIndex], document.querySelector('.view3d-stage'), imageUrl(photosOf(product)[0], 220));
    add(product, quantity);
    swing(tag.current);
  }
  function useQuantity(value) { setQuantity(value); tag.current?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); setTimeout(() => swing(tag.current), 450); }
  function orderNow() { if (inStock) noteOrder({ shop: store, items: [{ product, quantity }], url: orderUrl }); }
  function updateQuantity(value) { setQuantity(inStock ? Math.max(1, Math.min(product.stock, Number(value) || 1)) : 1); }
  async function share() {
    const link = { title: product.name, text: `${product.name} — ${money(product.price)}`, url: window.location.href };
    try { if (navigator.share) await navigator.share(link); else { await navigator.clipboard.writeText(link.url); setMessage('Link copied'); } } catch {}
  }

  const inBasket = items.find(item => String(item.product.id) === String(product.id))?.quantity || 0;
  const cloth = clothOf(product.category), look = tint ? { ...cloth, ...tint } : cloth;
  const sameShop = others.filter(item => shopLink === `/stores/${(item.seller || item.store || {}).slug || slugify((item.seller || item.store || {}).name || 'supplier')}`), kin = related.filter(item => !sameShop.slice(0, 5).includes(item));
  const sized = Boolean(size.w && (size.h || size.d));

  return <div className="item-page" style={{ '--h': look.h, '--s': `${look.s}%` }}>
    <div className="item-stage">
      <Cloth cloth={look}/>
      <div className="shell">
        <div className="breadcrumbs"><Link to="/">Home</Link><span>/</span><Link to={`/categories/${slugify(product.category)}`}>{product.category}</Link><span className="crumb-here">/</span><span className="crumb-here">{product.name}</span></div>
        <div className="item-grid">
          <Presentation key={product.id} product={product} imageIndex={imageIndex} go={go} trackProps={trackProps}/>
          <section className="item-buy" aria-label="Buy">
            <ProductLabels product={product}/>
            <div className="purchase-heading"><h1>{product.name}</h1><button type="button" className="share-button" onClick={share} aria-label={`Share ${product.name}`}><Share2 size={18}/></button></div>
            {message && <div className="inline-success" role="status"><Check size={14}/>{message}</div>}
            <Link to={shopLink} className="item-shop"><span className="store-avatar"><Store size={18}/></span><span><b>{store.name || 'Local shop'}</b><small>{place(store)}</small></span>{store.verified && <Verified/>}<ArrowRight size={16}/></Link>
            {product.reviewCount > 0 && <div className="rating-row"><Star size={14} fill="currentColor"/> {product.rating} <span>({product.reviewCount} reviews)</span></div>}
            <Options product={product} market={market}/>
            <div className="price-tag" ref={tag}>
              <svg className="tag-cord" viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 8C50 52 110 -22 200 50M0 8C44 66 120 -6 200 50"/></svg>
              <div className="tag-top"><i aria-hidden="true"/>
                <p className="tag-price">{cutOf(product) > 0 && <s><span className="visually-hidden">Before: RWF </span>{product.wasPrice.toLocaleString('en-US')}</s>}<small>RWF</small><strong>{product.price.toLocaleString('en-US')}</strong><span>/ {product.unit}</span></p>
                <p className={`tag-stock ${!inStock ? 'is-out' : isLow(product) ? 'is-low' : ''}`}>{!inStock ? 'Out of stock. Ask the shop when it is back.' : isLow(product) ? <><b>Only {product.stock} left.</b> Ask the shop to keep {product.stock === 1 ? 'it' : 'one'} for you.</> : <><i/>In stock, {product.stock < 1e5 ? `${product.stock.toLocaleString('en-US')} ${product.unit}${product.stock === 1 ? '' : 's'} available` : 'a large quantity available'}</>}</p>
                {inStock && <div className="tag-actions"><div className="quantity-stepper">
                  <button aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => updateQuantity(quantity - 1)}><Minus size={16}/></button>
                  <input type="number" aria-label="Quantity" min="1" max={Math.max(1, product.stock)} value={quantity} onChange={event => updateQuantity(event.target.value)}/>
                  <button aria-label="Increase quantity" disabled={quantity >= product.stock} onClick={() => updateQuantity(quantity + 1)}><Plus size={16}/></button>
                </div>
                <button ref={buyRef} className="button-amber purchase-button" onClick={addToBasket}><ShoppingBag size={18}/> Add to basket</button></div>}
                {inStock && (quantity > 1 || inBasket > 0) && <p className="tag-total" role="status">{quantity > 1 && <span>{quantity} × {product.price.toLocaleString('en-US')} = <b>{money(product.price * quantity)}</b></span>}{inBasket > 0 && <Link to="/cart"><Check size={16}/>{inBasket} in your basket</Link>}</p>}
              </div>
              <div className="tag-stub">
                {store.phone ? <><a className="tag-whatsapp" href={orderUrl} target="_blank" rel="noopener noreferrer" onClick={orderNow}><MessageCircle size={24}/><span><b>{inStock ? 'Order on WhatsApp' : 'Ask when it is back'}</b><small>{inStock ? 'No account needed' : 'The message is already written'}</small></span></a><a className="tag-call" href={telUrl(store.phone)}><Phone size={20}/>Call</a></>
                  : <a className="tag-whatsapp" href={whatsappUrl(supportPhone, `Hello BereProperty, I have a question about “${product.name}”.`)} target="_blank" rel="noopener noreferrer"><MessageCircle size={24}/><span><b>Ask BereProperty</b><small>We answer on WhatsApp</small></span></a>}
              </div>
            </div>
            <p className="item-promise"><ShieldCheck size={19}/><span><b>You pay the shop, not this site.</b> Agree on stock, delivery and payment first.</span></p>
          </section>
        </div>
      </div>
    </div>
    <div className={`mobile-purchase-bar ${barHidden ? 'is-hidden' : ''}`} inert={barHidden}>
      <div className="mobile-purchase-total"><small>{quantity} × {product.unit}</small><b>{money(product.price * quantity)}</b></div>
      {store.phone && inStock && <a className="mobile-whatsapp" href={orderUrl} target="_blank" rel="noopener noreferrer" onClick={orderNow} aria-label="Order on WhatsApp"><MessageCircle size={21}/></a>}
      <button className="button-amber" disabled={!inStock} onClick={addToBasket}><ShoppingBag size={16}/>{inStock ? 'Add to basket' : 'Out of stock'}</button>
    </div>
    <div className="shell">
      <section className="item-about">
        <div><h2>About it</h2><p>{product.description || 'The shop has not written a description yet. Ask about the size, the material and delivery.'}</p>{store.verified && <p className="item-verified"><Verified/>{VERIFIED_MEANS}</p>}</div>
        <dl>{specs.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}<div><dt>Category</dt><dd><Link to={`/categories/${slugify(product.category)}`}>{product.category}</Link></dd></div><div><dt>Returns</dt><dd>{product.refundPolicy || 'Ask the shop'}</dd></div></dl>
      </section>
      <div className={`item-help ${sized || soldByArea(product) ? '' : 'is-two'}`}>
        {soldByArea(product) ? <AreaCheck product={product} onUse={useQuantity}/> : sized && <FitCheck size={size} name={product.name}/>}
        <AskShop product={product} store={store} quantity={quantity} sized={sized}/>
      </div>
      {sameShop.length > 1 && <section className="item-more"><div className="home-heading"><h2>More from {store.name}</h2><Link to={shopLink} className="text-link">Visit the shop <ArrowRight size={15}/></Link></div><div className="products-grid">{sameShop.slice(0, 5).map(item => <ProductCard key={item.id} product={item}/>)}</div></section>}
      <AdSlot place="product" count={2} avoid={[product, ...related, ...sameShop.slice(0, 5)]}/>
      {kin.length > 0 && <section className="item-more"><div className="home-heading"><h2>{kin[0].category === product.category ? 'Similar products' : 'Other products'}</h2><Link to={kin[0].category === product.category ? `/categories/${slugify(product.category)}` : '/shop'} className="text-link">See all <ArrowRight size={15}/></Link></div><div className="products-grid">{kin.map(item => <ProductCard key={item.id} product={item}/>)}</div></section>}
    </div>
  </div>;
}
