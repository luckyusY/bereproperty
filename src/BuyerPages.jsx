import React, { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, MapPin, MessageCircle, PackageCheck, Phone, ShieldCheck } from 'lucide-react';
import AdSlot from './ads/AdSlot.jsx';
import { api } from './api.js';
import { BERE_SAVED_KEY, groupBy, LoadFailed, Loading, PlaceFields, ProductCard, ProductSkeletons, readSavedProducts } from './components.jsx';
import { useAuth, useCart } from './contexts.jsx';
import OnMat from './OnMat.jsx';
import { noteSaved } from './popups/news.js';
import { isPhone, money, slugify, telUrl, whatsappUrl } from './data.js';

const shopOf = product => product.store?.name ? product.store : product.seller || {};
const shopKey = item => shopOf(item.product).slug || slugify(shopOf(item.product).name || 'shop');

export function CheckoutPage() {
  const cart = useCart();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ province: 'Kigali City', district: '', address: '', notes: '', phone: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  useEffect(() => { if (user?.phone) setForm(current => ({ ...current, phone: current.phone || user.phone })); }, [user]);
  if (loading || (user?.role === 'buyer' && !cart.ready)) return <Loading label="Opening your order"/>;
  if (!user) return <Navigate to={`/sign-in?next=${encodeURIComponent('/checkout')}`} replace/>;
  if (sent) return <Navigate to="/account/orders" state={{ newOrders: sent }} replace/>;
  if (!cart.items.length || user.role !== 'buyer') return <Navigate to="/cart" replace/>;
  const shops = [...groupBy(cart.items, shopKey).values()];
  const set = key => event => setForm({ ...form, [key]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    if (!isPhone(form.phone)) return setError('Enter a phone number the shop can call, for example 078X XXX XXX.');
    setBusy(true); setError('');
    try {
      await api('/orders', { method: 'POST', body: JSON.stringify({ items: cart.items.map(({ product, quantity }) => ({ productId: product.id, quantity })), delivery: form }) });
      setSent(shops.length);
      cart.clear();
    } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }
  return <div className="shell checkout-page">
    <div className="breadcrumbs"><Link to="/cart">Basket</Link><span>/</span>Order request</div>
    <div className="basket-heading"><h1>Send your order request</h1><p>{shops.length > 1 ? `Each of the ${shops.length} shops gets its own request` : `${shopOf(shops[0][0].product).name} gets your request`} and will contact you to confirm stock and delivery.</p></div>
    <div className="basket-layout">
      <form className="checkout-form" onSubmit={submit}>
        <label>Phone number<input required type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} placeholder="078X XXX XXX"/><small>The shop will call or WhatsApp this number.</small></label>
        <PlaceFields value={form} onChange={place => setForm({ ...form, ...place })}/>
        <label>Street, sector or pickup point (optional)<input autoComplete="street-address" value={form.address} onChange={set('address')}/></label>
        <label>Note for the shop (optional)<textarea maxLength="1000" value={form.notes} onChange={set('notes')} placeholder="When you need it, site access, colour or size"/></label>
        {error && <div className="form-error" role="alert">{error}</div>}
        <button disabled={busy} className="button-amber">{busy ? 'Sending…' : 'Send order request'} <ArrowRight size={15}/></button>
        <p className="checkout-note"><ShieldCheck size={17}/>No payment is taken now. Agree on price, transport and payment with the shop first.</p>
      </form>
      <aside className="basket-summary">
        {shops.map(items => <div className="checkout-shop" key={shopKey(items[0])}><b>{shopOf(items[0].product).name}</b>{items.map(({ product, quantity }) => <span key={product.id}><span>{quantity} × {product.name}</span><span>{money(product.price * quantity)}</span></span>)}</div>)}
        <div className="basket-summary-total"><span>Products</span><b>{money(cart.subtotal)}</b></div>
      </aside>
    </div>
  </div>;
}

export function SavedProductsPage() {
  const [ids] = useState(readSavedProducts);
  const [products, setProducts] = useState([]);
  const [state, setState] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setState('loading');
    Promise.all(ids.map(id => api(`/products/${id}`).catch(error => { if (error.status === 404) return null; throw error; })))
      .then(results => { if (active) { setProducts(results.filter(Boolean).reverse()); setState('ready'); } })
      .catch(() => active && setState('failed'));
    return () => { active = false; };
  }, [attempt]);
  const save = product => { localStorage.setItem(BERE_SAVED_KEY, JSON.stringify([...new Set([...readSavedProducts(), String(product.id)])])); noteSaved([product]); setProducts([product]); };
  return <div className="shell account-page">
    <div className="basket-heading"><h1>Saved products</h1><p>Kept on this device. No account needed.</p></div>
    {state === 'failed' ? <LoadFailed onRetry={() => setAttempt(count => count + 1)}/> : state === 'loading' ? <div className="products-grid"><ProductSkeletons count={Math.min(ids.length, 8)}/></div>
      : products.length ? <div className="products-grid">{products.map(product => <ProductCard key={product.id} product={product}/>)}</div>
        : <OnMat inset title="Nothing saved yet" text="Tap the heart on a product to find it here later. You can start with these." act="save" onAct={save}><Link to="/shop" className="button-dark">See all products</Link></OnMat>}
    <AdSlot place="saved" count={2} avoid={products}/>
  </div>;
}

const statusText = { requested: ['Waiting for the shop', 'New request'], accepted: ['Accepted', 'Accepted'], rejected: ['Declined', 'Declined'] };
export function OrdersPage({ seller = false }) {
  const { state } = useLocation();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  useEffect(() => {
    let active = true;
    api(seller ? '/seller/orders' : '/account/orders').then(data => active && setOrders(data.items || [])).catch(failure => active && setError(failure.message)).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [seller]);
  async function update(id, status) {
    if (status === 'rejected' && !window.confirm('Decline this order? This cannot be undone.')) return;
    setBusyId(id); setError('');
    try {
      const { order } = await api(`/seller/orders/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      setOrders(current => current.map(item => item._id === id ? { ...item, status: order.status } : item));
    } catch (failure) { setError(failure.message); } finally { setBusyId(''); }
  }
  return <div className="shell account-page">
    <div className="basket-heading"><h1>{seller ? 'Orders from buyers' : 'Your orders'}</h1><p>{seller ? 'Accept an order to reserve the stock, then contact the buyer about delivery and payment.' : 'See what each shop answered, or contact the shop directly.'}</p></div>
    {!seller && state?.newOrders > 0 && <div className="basket-notice is-success" role="status"><p><b>Your order request was sent.</b> {state.newOrders > 1 ? 'The shops' : 'The shop'} will contact you to confirm. To speed things up, message them on WhatsApp below.</p></div>}
    {error && <div className="form-error" role="alert">{error}</div>}
    {loading ? <Loading label="Loading orders"/> : !orders.length ? !error && (seller ? <div className="empty-results"><PackageCheck/><h2>No orders yet</h2><p>Orders sent through BereProperty appear here. Orders sent by WhatsApp go straight to your phone.</p><Link to="/seller/products" className="button-dark">See your products</Link></div>
      : <OnMat inset title="No orders yet" text="Orders you send through your account appear here. WhatsApp orders stay in your WhatsApp chat."><Link to="/shop" className="button-dark">See all products</Link></OnMat>)
      : <div className="order-list">{orders.map(order => {
        const phone = seller ? order.delivery.phone || order.buyer?.phone : order.store?.phone;
        const name = seller ? order.buyer?.name || 'Buyer' : order.store?.name || 'Shop';
        const text = seller ? `Hello ${name}, this is about your BereProperty order ${order.orderNumber}: ${order.items.map(item => `${item.quantity} × ${item.name}`).join(', ')}.` : `Hello ${name}, I sent you order ${order.orderNumber} on BereProperty: ${order.items.map(item => `${item.quantity} × ${item.name}`).join(', ')}. Can you confirm?`;
        return <article className="order-card" key={order._id}>
          <header><div><b>{name}</b><small>{new Date(order.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} · {order.orderNumber}</small></div><span className={`order-status status-${order.status}`}>{statusText[order.status]?.[seller ? 1 : 0] || order.status}</span></header>
          <ul className="order-lines">{order.items.map((item, index) => <li key={index}><span>{item.quantity} × {item.name}</span><span>{money(item.unitPrice * item.quantity)}</span></li>)}<li><b>Total</b><b>{money(order.subtotal)}</b></li></ul>
          <p className="order-place"><MapPin size={15} aria-hidden="true"/>{[order.delivery.address, order.delivery.district, order.delivery.province].filter(Boolean).join(', ')}</p>
          {order.delivery.notes && <p className="order-note">“{order.delivery.notes}”</p>}
          <div className="order-actions">
            {phone && <><a className="button-whatsapp" href={whatsappUrl(phone, text)} target="_blank" rel="noopener noreferrer"><MessageCircle size={16}/> WhatsApp</a><a className="button-outline" href={telUrl(phone)}><Phone size={15}/> Call</a></>}
            {seller && order.status === 'requested' && <><button className="button-outline" disabled={busyId === order._id} onClick={() => update(order._id, 'rejected')}>Decline</button><button className="button-amber" disabled={busyId === order._id} onClick={() => update(order._id, 'accepted')}><Check size={15}/> Accept order</button></>}
          </div>
        </article>;
      })}</div>}
    {!seller && <AdSlot place="account" count={2}/>}
  </div>;
}
