import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, PhoneCall, Send, Store } from 'lucide-react';
import { api } from './api.js';
import { LoadFailed, Loading } from './components.jsx';
import { useAuth } from './contexts.jsx';
import { isPhone } from './data.js';
import { PhotoPicker } from './SellerPages.jsx';
import { Seal, Verified, VERIFIED_MEANS } from './Verified.jsx';

const day = value => value ? new Intl.DateTimeFormat('en-RW', { dateStyle: 'long' }).format(new Date(value)) : '';

export default function SellerVerification() {
  const { user, store } = useAuth();
  const [state, setState] = useState(null);
  const [failed, setFailed] = useState(false);
  const [form, setForm] = useState({ contactName: user?.name || '', contactPhone: store?.phone || '', address: '', registration: '', note: '' });
  const [photos, setPhotos] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const load = () => { setFailed(false); api('/seller/verification').then(result => { setState(result); if (result.request) setForm(current => Object.fromEntries(Object.keys(current).map(key => [key, result.request[key] || current[key]]))); }).catch(() => setFailed(true)); };
  useEffect(load, []);
  const set = key => event => setForm(current => ({ ...current, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    if (!isPhone(form.contactPhone)) return setError('Enter a full phone number, for example 078X XXX XXX.');
    setBusy(true); setError('');
    const body = new FormData();
    Object.entries(form).forEach(([key, value]) => body.append(key, value));
    if (photos[0]) body.append('photo', photos[0].file);
    try { setState(await api('/seller/verification', { method: 'POST', body })); window.scrollTo({ top: 0 }); } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }

  const status = state?.verified ? 'verified' : state?.request?.status;
  return <div className="shell account-page product-form-page">
    <Link to="/seller" className="back-link"><ArrowLeft size={14}/> Your shop</Link>
    <h1>Verified badge</h1>
    {failed ? <LoadFailed onRetry={load}/> : !state ? <Loading/> : status === 'verified' ? <div className="verify-state is-done">
      <Seal size={64}/>
      <div><h2>{store?.name} is verified</h2><p>Buyers see the badge on your shop and on every product. If you change your shop name or phone number, we check again.</p>{store?.slug && <Link className="button-outline" to={`/stores/${store.slug}`}>See your shop as a buyer</Link>}</div>
    </div> : status === 'requested' ? <div className="verify-state">
      <ol className="verify-steps">
        <li className="is-done"><i><Check size={17}/></i><span><b>Request sent</b>{day(state.request.requestedAt)}</span></li>
        <li className="is-now"><i><PhoneCall size={17}/></i><span><b>We call you</b>{state.request.contactPhone ? `On ${state.request.contactPhone}. ` : ''}Keep your ID or business papers near you.</span></li>
        <li><i><Seal size={20}/></i><span><b>Badge on your shop</b>It appears as soon as we approve.</span></li>
      </ol>
    </div> : <>
      {status === 'declined' && <div className="basket-notice" role="status"><p><b>Your shop is not verified yet.</b> {state.request.reason || 'Check your answers and ask again.'}</p></div>}
      <div className="verify-pitch">
        <div className="verify-example" aria-hidden="true"><span className="store-avatar"><Store size={20}/></span><span><b>{store?.name || 'Your shop'}</b><Verified/></span></div>
        <p>Buyers trust a shop that has been checked. It is free. We call you, check your shop name, phone and address, then the badge shows on all your products.</p>
      </div>
      <form className="listing-form" onSubmit={submit}>
        <label>Owner’s full name<input required minLength="3" maxLength="120" autoComplete="name" value={form.contactName} onChange={set('contactName')}/><small>As written on your ID.</small></label>
        <label>Phone number we should call<input required type="tel" inputMode="tel" value={form.contactPhone} onChange={set('contactPhone')} placeholder="078X XXX XXX"/></label>
        <label>Where is the shop?<textarea required minLength="6" maxLength="300" rows="3" value={form.address} onChange={set('address')} placeholder="Sector, street, and something close by"/></label>
        <label>Business number, TIN (optional)<input maxLength="40" value={form.registration} onChange={set('registration')}/></label>
        <PhotoPicker photos={photos} onChange={setPhotos} max={1} help="A photo of your shop or workshop from outside. Do not send a photo of your ID."/>
        <label>Anything else? (optional)<textarea maxLength="500" rows="2" value={form.note} onChange={set('note')} placeholder="Best time to call you"/></label>
        <small>Only BereProperty sees these answers. Buyers never do.</small>
        {error && <div role="alert" className="form-error">{error}</div>}
        <button disabled={busy} className="button-amber"><Send size={16}/> {busy ? 'Sending…' : 'Ask for the badge'}</button>
      </form>
    </>}
    {state && status !== 'verified' && <p className="verify-means">What buyers read next to the badge: “{VERIFIED_MEANS}”</p>}
  </div>;
}
