import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Box, Camera, Check, MessageCircle, PackageCheck, Pencil, Plus, Star, Store, X } from 'lucide-react';
import { api } from './api.js';
import { LoadFailed, Loading, photoOf, PlaceFields, showPlaceholder } from './components.jsx';
import { useAuth } from './contexts.jsx';
import { categories, imageUrl, isPhone, money, shrinkImage } from './data.js';
import FrontMarker from './FrontMarker.jsx';
import { Seal, Verified } from './Verified.jsx';
import { isFront } from './straighten.js';
import { buyerFacts, priceChange } from '../server/facts.js';

const MAX_PHOTOS = 8;
const shareUrl = product => `https://wa.me/?text=${encodeURIComponent(`${product.name}, ${money(product.price)} / ${product.unit}\n${window.location.origin}/products/${product._id}`)}`;

function SellerListing({ product, onRemove }) {
  const active = product.isActive !== false;
  return <article className="seller-listing">
    <img src={imageUrl(photoOf(product), 180)} alt="" onError={showPlaceholder}/>
    <div>
      <b>{product.name}</b>
      <span>{money(product.price)} / {product.unit}</span>
      <span className={product.stock > 0 && active ? 'listing-ok' : 'listing-problem'}>{!active ? 'Hidden, buyers cannot see it' : product.stock > 0 ? `${product.stock} in stock` : 'Out of stock, buyers cannot order it'}</span>
    </div>
    <div className="seller-listing-tools">
      {active && <a className="button-outline" href={shareUrl(product)} target="_blank" rel="noopener noreferrer"><MessageCircle size={15}/> Share</a>}
      <Link className="button-outline" to={`/seller/products/${product._id}/edit`}><Pencil size={14}/> Edit</Link>
      {onRemove && active && <button className="remove-listing" onClick={() => onRemove(product)}>Remove</button>}
    </div>
  </article>;
}

const NoListings = () => <div className="empty-results"><Camera/><h2>Add your first product</h2><p>You need a photo, a price and how many you have. Buyers can order as soon as you publish.</p><Link to="/seller/products/new" className="button-amber"><Plus size={16}/> Add product</Link></div>;

function useSellerProducts() {
  const [products, setProducts] = useState([]);
  const [state, setState] = useState('loading');
  const load = () => { setState('loading'); api('/seller/products').then(data => { setProducts(data.items || []); setState('ready'); }).catch(() => setState('failed')); };
  useEffect(load, []);
  return { products, setProducts, state, load };
}

export function SellerHome() {
  const { store } = useAuth();
  const { products, state, load } = useSellerProducts();
  const [waiting, setWaiting] = useState(0);
  useEffect(() => { api('/seller/orders').then(data => setWaiting((data.items || []).filter(order => order.status === 'requested').length)).catch(() => {}); }, []);
  return <div className="shell seller-dashboard">
    <div className="seller-dashboard-head"><div><h1>{store?.name || 'Your shop'} {store?.verified && <Verified/>}</h1><p>{waiting ? `${waiting} ${waiting === 1 ? 'order is' : 'orders are'} waiting for your answer.` : 'Add products and answer orders from here.'}</p></div><Link className="button-amber" to="/seller/products/new"><Plus size={15}/> Add product</Link></div>
    {store && !isPhone(store.phone) && <div className="basket-notice" role="status"><p><b>Buyers cannot call or WhatsApp you yet.</b> <Link to="/seller/store">Add your phone number</Link></p></div>}
    <div className="seller-dashboard-links">
      <Link to="/seller/orders"><PackageCheck/> Orders {waiting > 0 && <span className="count-badge">{waiting} new</span>}<ArrowRight/></Link>
      <Link to="/seller/products"><Box/> Products <ArrowRight/></Link>
      <Link to="/seller/store"><Pencil/> Shop details <ArrowRight/></Link>
      <Link to="/seller/verification"><Seal size={24}/> {store?.verified ? 'You are verified' : 'Get the verified badge'} <ArrowRight/></Link>
      {store?.slug && <Link to={`/stores/${store.slug}`}><Store/> See your shop <ArrowRight/></Link>}
    </div>
    <div className="home-heading"><h2>Latest products</h2>{products.length > 0 && <Link to="/seller/products" className="text-link">See all <ArrowRight size={14}/></Link>}</div>
    {state === 'loading' ? <Loading/> : state === 'failed' ? <LoadFailed onRetry={load}/> : products.length ? <div className="seller-listings">{products.slice(0, 4).map(product => <SellerListing key={product._id} product={product}/>)}</div> : <NoListings/>}
  </div>;
}

export function SellerProducts() {
  const { state: arrived } = useLocation();
  const { products, setProducts, state, load } = useSellerProducts();
  const [error, setError] = useState('');
  async function remove(product) {
    if (!window.confirm(`Remove “${product.name}” from your shop? Its photos are deleted too.`)) return;
    try { await api(`/seller/products/${product._id}`, { method: 'DELETE' }); setProducts(current => current.filter(item => item._id !== product._id)); } catch (failure) { setError(failure.message); }
  }
  return <div className="shell account-page">
    <Link to="/seller" className="back-link"><ArrowLeft size={14}/> Your shop</Link>
    <div className="page-heading"><h1>Your products</h1><Link className="button-amber" to="/seller/products/new"><Plus size={15}/> Add product</Link></div>
    {arrived?.saved && <div className="basket-notice is-success" role="status"><p><b>“{arrived.saved.name}” {arrived.created ? 'is now on BereProperty.' : 'was updated.'}</b> <Link to={`/products/${arrived.saved._id}`}>See it as a buyer</Link>{arrived.created && <> or <a href={shareUrl(arrived.saved)} target="_blank" rel="noopener noreferrer">share it on WhatsApp</a></>}</p></div>}
    {arrived?.no3d && <div className="form-error" role="alert">The 3D front was not saved. Open “{arrived.saved.name}” with Edit and save it again.</div>}
    {error && <div className="form-error" role="alert">{error}</div>}
    {state === 'loading' ? <Loading/> : state === 'failed' ? <LoadFailed onRetry={load}/> : products.length ? <div className="seller-listings">{products.map(product => <SellerListing key={product._id} product={product} onRemove={remove}/>)}</div> : <NoListings/>}
  </div>;
}

export function PhotoPicker({ photos, onChange, max = MAX_PHOTOS, moving = false, help = `Up to ${MAX_PHOTOS} photos. Best order: the whole front, the side, the inside, then close-ups. The main photo is what buyers see first.` }) {
  const previews = useRef([]);
  useEffect(() => () => previews.current.forEach(url => URL.revokeObjectURL(url)), []);
  function add(event) {
    const files = [...event.target.files].slice(0, max - photos.length);
    event.target.value = '';
    const added = files.map(file => { const url = URL.createObjectURL(file); previews.current.push(url); return { key: url, url, file }; });
    onChange([...photos, ...added]);
  }
  return <fieldset className="photo-picker"><legend>{moving ? 'Photo or GIF' : max > 1 ? 'Photos' : 'Photo (optional)'}</legend>
    <div className="photo-grid">
      {photos.map((photo, index) => <div className="photo-tile" key={photo.key}>
        <img src={photo.file ? photo.url : imageUrl(photo.url, 280)} alt={`Photo ${index + 1}`} onError={showPlaceholder}/>
        {max === 1 ? null : index === 0 ? <span className="photo-main">Main photo</span> : <button type="button" className="photo-main" onClick={() => onChange([photo, ...photos.filter(item => item !== photo)])} aria-label={`Make photo ${index + 1} the main photo`}><Star size={13}/> Make main</button>}
        <button type="button" className="photo-remove" onClick={() => onChange(photos.filter(item => item !== photo))} aria-label={`Remove photo ${index + 1}`}><X size={16}/></button>
      </div>)}
      {photos.length < max && <label className="photo-add"><Camera size={24}/><span>{moving ? 'Add photo or GIF' : max === 1 ? 'Add photo' : photos.length ? 'Add more' : 'Add photos'}</span><input type="file" accept={`image/png,image/jpeg,image/webp${moving ? ',image/gif' : ''}`} multiple={max > 1} onChange={add}/></label>}
    </div>
    <small>{help}</small>
  </fieldset>;
}

const units = ['piece', 'set', 'box', 'bag', 'roll', 'metre', 'm²', 'kg', 'litre', 'sheet', 'pair', 'day'];
export function ProductForm({ admin = false }) {
  const { id } = useParams();
  const edit = Boolean(id);
  const listPath = admin ? '/admin/listings' : '/seller/products';
  const base = admin ? '/admin/products' : '/seller/products';
  const navigate = useNavigate();
  const [stores, setStores] = useState([]);
  const [form, setForm] = useState({ name: '', description: '', category: '', price: '', unit: 'piece', stock: '', size: {}, ...(admin ? { store: 'bereproperty' } : {}) });
  const [photos, setPhotos] = useState([]);
  const [front, setFront] = useState(null);
  const savedFront = useRef(null);
  const original = useRef('');
  const before = useRef(null);
  const [ready, setReady] = useState(!edit);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!edit) return;
    (admin ? api(`/admin/products/${id}`).then(({ product }) => product) : api('/seller/products').then(({ items }) => items.find(item => item._id === id))).then(product => {
      if (!product) throw new Error('This product was not found.');
      before.current = product;
      setForm({ ...product, price: String(product.price), stock: String(product.stock), size: product.size || {} });
      const current = (product.images || []).map(image => ({ key: image.publicId, url: image.url, publicId: image.publicId }));
      original.current = current.map(photo => photo.publicId).join();
      setPhotos(current);
      savedFront.current = product.front ? { key: product.front.photo, points: product.front.points } : null;
      setFront(savedFront.current);
      setReady(true);
    }).catch(failure => setError(failure.message));
  }, [admin, edit, id]);
  useEffect(() => {
    if (!admin || edit) return;
    (async () => {
      const all = [];
      for (let page = 1, pages = 1; page <= pages; page++) { const data = await api(`/admin/stores?status=active&limit=50&page=${page}`); all.push(...data.items); pages = data.pages; }
      setStores(all.filter(store => store.owner?.role !== 'admin').sort((a, b) => a.name.localeCompare(b.name)));
    })().catch(failure => setError(failure.message));
  }, [admin, edit]);

  // Lowering a price that stood for a week shows buyers the old one. The seller sees that before saving.
  const price = Number(form.price), crossed = before.current && price > 0 && buyerFacts({ price, ...before.current, ...priceChange(before.current, price), price }).wasPrice;
  const set = key => event => setForm({ ...form, [key]: event.target.value });
  async function submit(event) {
    event.preventDefault();
    if (!photos.length && !window.confirm('Publish without a photo? Buyers will only see a grey picture.')) return;
    setBusy(true); setError('');
    try {
      const files = await Promise.all(photos.filter(photo => photo.file).map(photo => shrinkImage(photo.file)));
      const body = new FormData();
      let saved;
      if (edit) {
        const { name, description, category, unit } = form;
        const result = await api(`${base}/${id}`, { method: 'PATCH', body: JSON.stringify({ name, description, category, unit, price: Number(form.price), stock: Number(form.stock), size: form.size, ...(admin && { picked: Boolean(form.picked) }) }) });
        saved = result.product || result;
        const order = photos.map(photo => photo.publicId || 'new');
        if (order.join() !== original.current) {
          body.append('order', JSON.stringify(order));
          files.forEach(file => body.append('images', file));
          saved = { ...saved, images: (await api(`${base}/${id}/images`, { method: 'PUT', body })).images };
        }
      } else {
        for (const key of ['name', 'description', 'category', 'price', 'unit', 'stock', ...(admin ? ['store'] : [])]) body.append(key, form[key]);
        if (admin) body.append('picked', Boolean(form.picked));
        body.append('size', JSON.stringify(form.size));
        files.forEach(file => body.append('images', file));
        const result = await api(base, { method: 'POST', body });
        saved = result.product || result;
      }
      const place = photos.findIndex(photo => photo.key === front?.key), marked = place >= 0 && isFront(front.points) ? { photo: saved.images[place].publicId, points: front.points } : null;
      let no3d = false;
      // The product itself is saved by now, so a problem here must not send the seller back to publish it twice.
      if (JSON.stringify(marked) !== JSON.stringify(savedFront.current && { photo: savedFront.current.key, points: savedFront.current.points })) await api(`${base}/${saved._id}/front`, { method: 'PUT', body: JSON.stringify({ front: marked }) }).catch(() => { no3d = true; });
      navigate(listPath, { state: { saved: { _id: saved._id, name: saved.name, price: saved.price, unit: saved.unit }, created: !edit, no3d } });
    } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }

  return <div className="shell account-page product-form-page">
    <Link to={listPath} className="back-link"><ArrowLeft size={14}/> Back to products</Link>
    <h1>{edit ? 'Edit product' : 'Add a product'}</h1>
    {!ready ? error ? <div role="alert" className="form-error">{error}</div> : <Loading label="Opening product"/> : <form className="listing-form" onSubmit={submit}>
      <PhotoPicker photos={photos} onChange={setPhotos}/>
      {admin && (edit ? <p className="muted-copy">Shop: <b>{form.store?.name || '…'}</b></p> : <label>Shop<select required value={form.store} onChange={set('store')}><option value="bereproperty">BereProperty (our own shop)</option>{stores.map(store => <option key={store._id} value={store._id}>{store.name}</option>)}</select><small>{form.store === 'bereproperty' ? 'Buyers will see BereProperty as the seller and contact your support number.' : 'Buyers will see this shop as the seller.'}</small></label>)}
      <label>Product name<input required maxLength="140" value={form.name} onChange={set('name')} placeholder="e.g. Wardrobe, 3 doors, 1.8 m wide"/><small>Include the size, colour or brand. Buyers search for these words.</small></label>
      <label>Category<select required value={form.category} onChange={set('category')}><option value="">Choose a category</option>{categories.map(name => <option key={name}>{name}</option>)}</select></label>
      <div className="form-row">
        <label>Price (RWF)<input required type="number" inputMode="numeric" min="1" value={form.price} onChange={set('price')}/>{Number(form.price) > 0 && <small>Buyers see {money(Number(form.price))} / {form.unit || 'piece'}{crossed && <>, with the old price crossed out: <s>{crossed.toLocaleString('en-US')}</s></>}</small>}</label>
        <label>Sold per<input required maxLength="24" list="product-units" value={form.unit} onChange={set('unit')}/><datalist id="product-units">{units.map(unit => <option key={unit} value={unit}/>)}</datalist></label>
      </div>
      <label>How many do you have?<input required type="number" inputMode="numeric" min="0" step="1" value={form.stock} onChange={set('stock')}/><small>{form.stock !== '' && Number(form.stock) === 0 ? 'With 0, buyers see “Out of stock” and cannot order.' : 'Buyers cannot order more than this.'}</small></label>
      <fieldset className="size-fields"><legend>Size in cm (optional)</legend>
        <div>{[['width', 'Width'], ['depth', 'Depth'], ['height', 'Height']].map(([side, label]) => <label key={side}>{label}<input type="number" inputMode="decimal" min="1" max="1000" step="0.1" value={form.size[side] ?? ''} onChange={event => setForm({ ...form, size: { ...form.size, [side]: event.target.value } })}/></label>)}</div>
        <small>Measure the outside. Buyers see it to scale beside a person and check if it fits.</small>
      </fieldset>
      <FrontMarker photos={photos} size={form.size} value={front} onChange={setFront}/>
      <label>Description<textarea maxLength="5000" rows="5" value={form.description} onChange={set('description')} placeholder="Size, material, colour, condition, delivery"/></label>
      {admin && <label className="tick-row"><input type="checkbox" checked={Boolean(form.picked)} onChange={event => setForm({ ...form, picked: event.target.checked })}/><span><b>Our pick</b><small>Puts a star badge on the photo. Choose products you would recommend to a friend.</small></span></label>}
      {error && <div role="alert" className="form-error">{error}</div>}
      <button disabled={busy} className="button-amber">{busy ? 'Saving…' : edit ? 'Save changes' : 'Publish product'} <ArrowRight size={15}/></button>
    </form>}
  </div>;
}

// The same form for a seller and for an administrator who corrects a shop. "save" sends it, and "saved" is what to say afterwards.
export function ShopForm({ store, save, saved, phoneNote = '', nameNote = '', about = 'About your shop', button = 'Save shop details' }) {
  const [form, setForm] = useState({ name: store?.name || '', phone: store?.phone || '', province: store?.province || 'Kigali City', district: store?.district || '', description: store?.description || '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const change = values => { setForm(current => ({ ...current, ...values })); save.reset(); };
  async function submit(event) {
    event.preventDefault();
    if (!isPhone(form.phone)) return setError('Enter a full phone number, for example 078X XXX XXX.');
    setBusy(true); setError('');
    try { await save.send(form); } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }
  return <form className="listing-form" onSubmit={submit}>
    <label>Shop name<input required maxLength="120" value={form.name} onChange={event => change({ name: event.target.value })}/>{nameNote && <small>{nameNote}</small>}</label>
    <label>Phone and WhatsApp number<input required type="tel" inputMode="tel" value={form.phone} onChange={event => change({ phone: event.target.value })} placeholder="078X XXX XXX"/><small>{phoneNote}</small></label>
    <PlaceFields value={form} onChange={change}/>
    <label>{about}<textarea maxLength="2000" rows="4" value={form.description} onChange={event => change({ description: event.target.value })} placeholder="What you sell, opening hours, delivery"/></label>
    {error && <div role="alert" className="form-error">{error}</div>}
    {saved && <div className="inline-success" role="status"><Check size={16}/> {saved}</div>}
    <button disabled={busy} className="button-amber">{busy ? 'Saving…' : button}</button>
  </form>;
}

export function StoreDetails() {
  const { store, setStore } = useAuth();
  const [saved, setSaved] = useState(false);
  const save = {
    reset: () => setSaved(false),
    send: async form => { const result = await api('/seller/store', { method: 'PATCH', body: JSON.stringify(form) }); setStore(result.store); setSaved(true); },
  };
  return <div className="shell account-page product-form-page">
    <Link to="/seller" className="back-link"><ArrowLeft size={14}/> Your shop</Link>
    <h1>Shop details</h1>
    <ShopForm store={store} save={save} saved={saved && <>Saved. <Link to={`/stores/${store.slug}`}>See your shop</Link></>} phoneNote={`Buyers use this number to order from you.${store?.verified ? ' If you change it or your shop name, we check your shop again before the badge comes back.' : ''}`}/>
  </div>;
}
