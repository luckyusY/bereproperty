import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, MessageCircle, Phone } from 'lucide-react';
import { api } from './api.js';
import { imageUrl, telUrl, whatsappUrl } from './data.js';
import { Seal } from './Verified.jsx';

const checks = ['I called and the owner answered', 'The shop name and address are right', 'I saw the shop or its products, in person or by video call'];
const day = value => value ? new Intl.DateTimeFormat('en-RW', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '';

function Request({ store, onDone, notify }) {
  const { verification: asked = {}, owner = {} } = store;
  const [ticked, setTicked] = useState([]);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const phone = asked.contactPhone || store.phone;
  async function decide(verified) {
    setBusy(true);
    try {
      await api(`/admin/stores/${store._id}/moderation`, { method: 'PATCH', body: JSON.stringify(verified ? { verified } : { verified, reason }) });
      onDone({ name: store.name, phone, verified, reason });
    } catch (failure) { notify('', failure.message); setBusy(false); }
  }
  return <article className="verify-request">
    <header><div><h2>{store.name}</h2><small>Asked {day(asked.requestedAt)}</small></div><Link className="admin-action" to={`/stores/${store.slug}`} target="_blank">See the shop</Link></header>
    <div className="verify-facts">
      {asked.photo?.url && <a href={asked.photo.url} target="_blank" rel="noopener noreferrer"><img src={imageUrl(asked.photo.url, 480)} alt={`${store.name} from outside`}/></a>}
      <dl>
        <dt>Owner</dt><dd>{asked.contactName || owner?.name || 'Not given'}<small>{owner?.email}</small></dd>
        <dt>Phone</dt><dd>{phone}{store.phone && store.phone !== phone && <small>Shop number: {store.phone}</small>}</dd>
        <dt>Address</dt><dd>{asked.address || 'Not given'}<small>{[store.district, store.province].filter(Boolean).join(', ')}</small></dd>
        <dt>TIN</dt><dd>{asked.registration || 'Not given'}</dd>
        {asked.note && <><dt>Note</dt><dd>{asked.note}</dd></>}
      </dl>
    </div>
    <div className="admin-action-stack">
      <a className="admin-action" href={telUrl(phone)}><Phone size={15}/> Call</a>
      <a className="admin-action" href={whatsappUrl(phone, `Hello ${asked.contactName || ''}, this is BereProperty about the verified badge for ${store.name}.`)} target="_blank" rel="noopener noreferrer"><MessageCircle size={15}/> WhatsApp</a>
      {asked.address && <a className="admin-action" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${asked.address}, ${store.district || ''} Rwanda`)}`} target="_blank" rel="noopener noreferrer"><MapPin size={15}/> Map</a>}
    </div>
    {declining ? <div className="verify-decline">
      <label>What must the seller fix?<textarea autoFocus maxLength="300" rows="2" value={reason} onChange={event => setReason(event.target.value)} placeholder="For example: nobody answered on this number"/></label>
      <div className="admin-action-stack"><button className="admin-action" disabled={busy || reason.trim().length < 5} onClick={() => decide(false)}>Send this answer</button><button className="admin-action quiet" onClick={() => setDeclining(false)}>Go back</button></div>
    </div> : <>
      <fieldset className="verify-checks"><legend>Tick each one after you check it</legend>{checks.map(text => <label key={text}><input type="checkbox" checked={ticked.includes(text)} onChange={event => setTicked(current => event.target.checked ? [...current, text] : current.filter(item => item !== text))}/>{text}</label>)}</fieldset>
      <div className="verify-decision"><button className="button-amber" disabled={busy || ticked.length < checks.length} onClick={() => decide(true)}><Seal size={20}/> Give the badge</button><button className="admin-action quiet" disabled={busy} onClick={() => setDeclining(true)}>Not yet</button></div>
    </>}
  </article>;
}

export default function AdminVerification({ notify, onChange }) {
  const [items, setItems] = useState(null);
  const [failed, setFailed] = useState('');
  const [last, setLast] = useState(null);
  const load = () => { setFailed(''); api('/admin/stores?status=requested&limit=50').then(data => setItems(data.items || [])).catch(failure => setFailed(failure.message)); };
  useEffect(load, []);
  function done(result) { setLast(result); setItems(current => current.filter(item => item.name !== result.name)); notify(''); onChange(); window.scrollTo({ top: 0 }); }
  const words = last && (last.verified ? `Good news: ${last.name} now has the verified badge on BereProperty.` : `BereProperty could not verify ${last.name} yet. ${last.reason.trim().replace(/[.!?]?$/, '.')} You can ask again from Your shop, Verified badge.`);
  return <section className="verify-list">
    {last && <div className="admin-alert success" role="status"><span>{last.verified ? `${last.name} is now verified.` : `${last.name} was not verified.`} <a href={whatsappUrl(last.phone, words)} target="_blank" rel="noopener noreferrer">Tell them on WhatsApp</a></span></div>}
    {failed ? <div className="admin-empty"><h2>Requests did not load</h2><p>{failed}</p><button className="admin-action" onClick={load}>Try again</button></div>
      : !items ? <div className="admin-loading"><span/>Loading requests…</div>
        : items.length ? items.map(store => <Request key={store._id} store={store} onDone={done} notify={notify}/>)
          : <div className="admin-empty"><Seal size={38}/><h2>No shop is waiting</h2><p>When a seller asks for the badge, the request appears here. You can also give the badge to a shop you know from Stores.</p><Link className="admin-action" to="/admin/stores">Open Stores</Link></div>}
  </section>;
}
