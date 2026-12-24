import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, MapPin, MessageCircle, Minus, Phone, Plus, Ruler, Share2, ShieldCheck, ShoppingBag, Star, Store, ZoomIn } from 'lucide-react';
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
import { cm, siblingsOf, sizeOf, view3d } from './shapes.js';

const place = store => [store.district, store.province].filter(Boolean).join(', ') || 'Rwanda';
const photosOf = product => (product.images?.length ? product.images.map(image => typeof image === 'string' ? image : image.url) : [product.image]).filter(Boolean);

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
          <img className="product-main-image" src={imageUrl(image, 1400)} alt={images.length > 1 ? `${product.name}, photo ${i + 1} of ${images.length}` : product.name} draggable={false} loading={i ? 'lazy' : undefined} onLoad={photoReady} onError={showPlaceholder}/>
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
  const { add } = useCart();
  const buyRef = useRef(null);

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
  useEffect(() => { setQuantity(1); setMessage(''); }, [id]);
  useEffect(() => {
    let active = true;
    setLoading(true); setFailed(false); setGone(false);
    api(`/products/${id}`).then(data => active && setProduct(data)).catch(error => { if (active) { setFailed(error.status !== 404); setGone(error.status === 404); } }).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [id, attempt]);
  useEffect(() => { document.title = product ? `${product.name} | BereProperty` : 'BereProperty | Furniture and building supplies in Kigali'; }, [product]);

  if (loading && !product) return <ProductPageSkeleton/>;
  if (failed && !product) return <div className="shell page-empty"><LoadFailed onRetry={() => setAttempt(count => count + 1)}/></div>;
  if (!product) return <div className="shell empty-results page-empty"><h1>This product is no longer sold</h1><p>The shop may have removed it.</p><Link className="button-dark" to="/shop">See other products</Link></div>;

  const store = product.seller || product.store || {};
  const shopLink = `/stores/${store.slug || slugify(store.name || 'supplier')}`;
  const inStock = product.stock > 0;
  const others = market.filter(item => String(item.id) !== String(id) && item.stock > 0);
  const related = [...others.filter(item => item.category === product.category), ...others.filter(item => item.category !== product.category)].slice(0, 4);
  const size = sizeOf(product);
  const measured = [['Width', size.w], ['Depth', size.d], ['Height', size.h]].filter(([, value]) => value);
  const specs = product.specs?.length ? product.specs : measured.map(([label, value]) => [label, cm(value)]);
  const summary = product.meta && !product.name.includes(product.meta) ? product.meta : !product.meta && measured.length === 3 ? `${measured.map(([, value]) => Math.round(value * 100)).join(' × ')} cm` : '';
  const orderUrl = whatsappUrl(store.phone, inStock
    ? `Hello ${store.name || 'there'}, I’d like to order ${quantity} × ${product.name} (${money(product.price)} / ${product.unit}). ${window.location.origin}/products/${product.id}`
    : `Hello ${store.name || 'there'}, when will ${product.name} be back in stock? ${window.location.origin}/products/${product.id}`);

  function addToBasket() {
    flyToBasket(document.querySelectorAll('.product-image-stage .product-main-image')[imageIndex], document.querySelector('.view3d-stage'), imageUrl(photosOf(product)[0], 220));
    add(product, quantity);
  }
  function orderNow() { if (inStock) noteOrder({ shop: store, items: [{ product, quantity }], url: orderUrl }); }
  function updateQuantity(value) { setQuantity(inStock ? Math.max(1, Math.min(product.stock, Number(value) || 1)) : 1); }
  async function share() {
    const link = { title: product.name, text: `${product.name} — ${money(product.price)}`, url: window.location.href };
    try { if (navigator.share) await navigator.share(link); else { await navigator.clipboard.writeText(link.url); setMessage('Link copied'); } } catch {}
  }

  return <div className="shell product-page">
    <div className="breadcrumbs"><Link to="/">Home</Link><span>/</span><Link to={`/categories/${slugify(product.category)}`}>{product.category}</Link><span className="crumb-here">/</span><span className="crumb-here">{product.name}</span></div>
    <div className="product-detail-layout">
      <Presentation key={product.id} product={product} imageIndex={imageIndex} go={go} trackProps={trackProps}/>
      <section className="product-purchase">
        <ProductLabels product={product}/>
        <div className="purchase-heading"><h1>{product.name}</h1><button type="button" className="share-button" onClick={share} aria-label={`Share ${product.name}`}><Share2 size={18}/></button></div>
        {message && <div className="inline-success" role="status"><Check size={14}/>{message}</div>}
        {summary && <p className="purchase-summary">{summary}</p>}
        {product.reviewCount > 0 && <div className="rating-row"><Star size={14} fill="currentColor"/> {product.rating} <span>({product.reviewCount} reviews)</span></div>}
        <div className="detail-price">{money(product.price)} <span>/ {product.unit}</span>{cutOf(product) > 0 && <s><span className="visually-hidden">Before: RWF </span>{product.wasPrice.toLocaleString('en-US')}</s>}</div>
        <Options product={product} market={market}/>
        <div className={`availability-note ${isLow(product) ? 'is-low' : ''}`}>{!inStock ? 'Out of stock. Ask the shop when it is back.' : isLow(product) ? <><b>Only {product.stock} left</b><span>{product.stock === 1 ? 'Message the shop to ask them to keep it for you.' : 'Message the shop to ask them to keep one for you.'}</span></> : <><span className="availability-dot"/>In stock, {product.stock < 1e5 ? `${product.stock.toLocaleString('en-US')} ${product.unit}s available` : 'a large quantity available'}</>}</div>
        <label className="quantity-label">Quantity <div className="quantity-stepper">
          <button aria-label="Decrease quantity" disabled={quantity <= 1 || !inStock} onClick={() => updateQuantity(quantity - 1)}><Minus size={14}/></button>
          <input type="number" min="1" max={Math.max(1, product.stock)} value={quantity} disabled={!inStock} onChange={event => updateQuantity(event.target.value)}/>
          <button aria-label="Increase quantity" disabled={quantity >= product.stock || !inStock} onClick={() => updateQuantity(quantity + 1)}><Plus size={14}/></button>
        </div></label>
        <button ref={buyRef} className="button-amber purchase-button" disabled={!inStock} onClick={addToBasket}><ShoppingBag size={17}/> Add to basket <span>{money(product.price * quantity)}</span></button>
        {store.phone && <a className="button-whatsapp contact-seller" href={orderUrl} target="_blank" rel="noopener noreferrer" onClick={orderNow}><MessageCircle size={16}/> {inStock ? 'Order on WhatsApp' : 'Ask when it is back'}</a>}
        <a className="button-outline contact-seller" href={store.phone ? telUrl(store.phone) : whatsappUrl(supportPhone, `Hello BereProperty, I have a question about “${product.name}”.`)}><Phone size={15}/> {store.phone ? 'Call the shop' : 'Ask BereProperty'}</a>
        <div className="buyer-promise"><ShieldCheck size={17}/><span><b>Pay the shop, not this site</b><small>Agree on stock, delivery and payment with the shop before you pay.</small></span></div>
        <div className="purchase-about">
          <Link to={shopLink} className="detail-store"><span className="store-avatar"><Store size={18}/></span><span><b>{store.name || 'Local shop'}</b><small><MapPin size={12}/>{place(store)}</small></span>{store.verified && <Verified/>}<ArrowRight size={15}/></Link>
          <p className="detail-description">{product.description || 'Ask the shop about size, price for larger orders and delivery.'}</p>
        </div>
      </section>
    </div>
    <div className={`mobile-purchase-bar ${barHidden ? 'is-hidden' : ''}`} inert={barHidden}>
      <div className="mobile-purchase-total"><small>{quantity} × {product.unit} · Total</small><b>{money(product.price * quantity)}</b></div>
      {store.phone && inStock && <a className="mobile-whatsapp" href={orderUrl} target="_blank" rel="noopener noreferrer" onClick={orderNow} aria-label="Order on WhatsApp"><MessageCircle size={21}/></a>}
      <button className="button-amber" disabled={!inStock} onClick={addToBasket}><ShoppingBag size={16}/>{inStock ? 'Add to basket' : 'Out of stock'}</button>
    </div>
    <section className="product-lower-grid">
      <div><h2>Details</h2>
        {specs.map(([label, value]) => <div className="spec-row" key={label}><span>{label}</span><b>{value}</b></div>)}
        <div className="spec-row"><span>Category</span><b>{product.category}</b></div>
        <div className="spec-row"><span>Sold by</span><Link to={shopLink}>{store.name || 'Local shop'}</Link></div>
        <div className="spec-row"><span>Return terms</span><b>{product.refundPolicy || 'Ask the shop'}</b></div>
      </div>
      <div className="seller-card"><h3>{store.name || 'Local shop'}</h3><p><MapPin size={13}/>{place(store)}</p><Link to={shopLink} className="text-link">Visit shop <ArrowRight size={14}/></Link>{store.verified && <div className="seller-trust"><Verified/><small>{VERIFIED_MEANS}</small></div>}</div>
    </section>
    <AdSlot place="product" count={2} avoid={[product, ...related]}/>
    {related.length > 0 && <section className="home-section related-products"><div className="home-heading"><h2>More products</h2><Link to="/shop" className="text-link">See all products <ArrowRight size={15}/></Link></div><div className="products-grid">{related.map(item => <ProductCard key={item.id} product={item}/>)}</div></section>}
  </div>;
}
