import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MessageCircle, Package } from 'lucide-react';
import { api } from './api.js';
import { Loading } from './components.jsx';
import { whatsappUrl } from './data.js';
import { ShopForm } from './SellerPages.jsx';
import { Verified } from './Verified.jsx';

const listed = words => words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0];

// An administrator corrects the details of any shop, open or hidden. The seller's own account is not touched.
export default function AdminShop() {
  const { id } = useParams();
  const [store, setStore] = useState(null);
  const [failed, setFailed] = useState('');
  const [stale, setStale] = useState(false);
  const [changed, setChanged] = useState(null);
  const load = () => { setFailed(''); setStale(false); setChanged(null); setStore(null); api(`/admin/stores/${id}`).then(data => setStore(data.store)).catch(failure => setFailed(failure.message)); };
  useEffect(load, [id]);

  const save = {
    reset: () => setChanged(null),
    send: async form => {
      try {
        const result = await api(`/admin/stores/${id}`, { method: 'PATCH', body: JSON.stringify({ ...form, updatedAt: store.updatedAt }) });
        setStore(current => ({ ...current, ...result.store, owner: current.owner }));
        setChanged(result.changed);
      } catch (failure) { setStale(failure.status === 409); throw failure; }
    },
  };
  const owner = store?.owner;
  const ours = owner?.role === 'admin';
  const words = changed?.length && `Hello${owner?.name ? ` ${owner.name}` : ''}, BereProperty updated the ${listed(changed)} of your shop ${store.name}. Please check it: ${window.location.origin}/stores/${store.slug}`;
  return <div className="shell account-page product-form-page">
    <Link to="/admin/stores" className="back-link"><ArrowLeft size={14}/> Back to stores</Link>
    <h1>Edit shop</h1>
    {!store ? failed ? <div role="alert" className="form-error">{failed} <button type="button" className="text-link" onClick={load}>Try again</button></div> : <Loading label="Opening shop"/> : <>
      <div className="shop-facts">
        <p><b>{ours ? 'BereProperty’s own shop' : owner?.name || 'No owner account'}</b>{owner && !ours && <span>{[owner.email, owner.phone].filter(Boolean).join(' · ')}</span>}</p>
        <p>{store.verified ? <Verified/> : <span>Not verified</span>}<span>{store.isActive ? 'Open to buyers' : 'Hidden from buyers'}</span></p>
        <p>{store.isActive && <Link className="admin-action" to={`/stores/${store.slug}`}>See the shop</Link>}<Link className="admin-action" to={`/admin/listings?q=${encodeURIComponent(store.name)}`}><Package size={15}/>Its products</Link></p>
      </div>
      <ShopForm key={store._id} store={store} save={save} about="About the shop" button="Save shop"
        nameNote={store.verified ? 'This shop has the verified badge. Check the new name and number with the seller before you save.' : 'Links people already shared keep working if you change the name.'}
        phoneNote="Buyers call and message this number to order."
        saved={changed && (changed.length ? <>Saved the {listed(changed)}. {!ours && <a href={whatsappUrl(owner?.phone || store.phone, words)} target="_blank" rel="noopener noreferrer"><MessageCircle size={15}/> Tell the seller on WhatsApp</a>}</> : 'Nothing was different, so nothing changed.')}/>
      {stale && <button type="button" className="button-outline" onClick={load}>Load the latest details</button>}
    </>}
  </div>;
}
