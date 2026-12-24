import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { useInView } from 'motion/react';
import { api } from './api.js';
import { LoadFailed, Loading, showPlaceholder, useMarket } from './components.jsx';
import { imageUrl, shrinkImage, supportPhone } from './data.js';
import { occasionOn } from './festive/calendar.js';
import { PhotoPicker } from './SellerPages.jsx';
import { AdFace } from './ads/AdSlot.jsx';
import { everyAd, placesOf } from './ads/library.js';
import { paints, places, siteAds, speeds } from './ads/places.js';
import './ads/ads.css';

const GIF_LIMIT = 4 * 1024 * 1024;
const blank = { title: '', accent: '', text: '', buttonLabel: '', link: '', paint: 'forest', startsOn: '', endsOn: '' };
// Dates are chosen and shown as days in Rwanda, which is always two hours ahead of UTC.
const dayInRwanda = value => value ? new Date(new Date(value).getTime() + 2 * 3600000).toISOString().slice(0, 10) : '';
const readable = value => new Intl.DateTimeFormat('en-RW', { dateStyle: 'medium', timeZone: 'Africa/Kigali' }).format(new Date(value));
function statusOf(item) {
  if (!item.isActive) return ['Hidden', false];
  if (item.endsAt && new Date(item.endsAt) < new Date()) return [`Ended ${readable(item.endsAt)}`, false];
  if (item.startsAt && new Date(item.startsAt) > new Date()) return [`Starts ${readable(item.startsAt)}`, false];
  return [item.endsAt ? `Showing until ${readable(item.endsAt)}` : 'Showing now', true];
}

const PlaceList = ({ value, onChange, legend }) => <fieldset className="ad-places"><legend>{legend}</legend>{Object.entries(places).map(([id, name]) => <label key={id}><input type="checkbox" checked={value.includes(id)} onChange={event => onChange(event.target.checked ? [...value, id] : value.filter(item => item !== id))}/>{name}</label>)}</fieldset>;

// An ad as visitors see it. It plays only while it is on the screen.
function Playing({ ad }) {
  const box = useRef(null), on = useInView(box, { amount: 0.4 }), near = useInView(box, { margin: '300px 0px', once: true });
  return <div className="ad-stage" ref={box} inert><AdFace ad={ad} on={on} near={near}/></div>;
}

function AdForm({ ad, onSaved, onClose }) {
  const [form, setForm] = useState(() => ad ? { ...blank, ...Object.fromEntries(Object.keys(blank).filter(key => ad[key] !== undefined).map(key => [key, ad[key]])), startsOn: dayInRwanda(ad.startsAt), endsOn: dayInRwanda(ad.endsAt) } : blank);
  const [photos, setPhotos] = useState(() => ad?.image ? [{ key: ad.image.publicId, ...ad.image }] : []);
  const [where, setWhere] = useState(ad?.places || Object.keys(places));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const field = key => ({ value: form[key], onChange: event => setForm(state => ({ ...state, [key]: event.target.value })) });
  const [photo] = photos, moving = photo?.file ? photo.file.type === 'image/gif' : photo?.moving;

  async function submit(event) {
    event.preventDefault();
    if (!photo) return setError('Add a photo or a GIF.');
    if (photo.file && moving && photo.file.size > GIF_LIMIT) return setError(`This GIF is ${(photo.file.size / 1048576).toFixed(1)} MB. Use one of 4 MB or less, so it opens fast on phones.`);
    if (!where.length) return setError('Choose at least one place.');
    if (form.startsOn && form.endsOn && form.endsOn < form.startsOn) return setError('The last day must be after the first day.');
    if (Boolean(form.buttonLabel.trim()) !== Boolean(form.link.trim())) return setError('A button needs both words and a link. Fill in both, or leave both empty.');
    setBusy(true); setError('');
    try {
      const body = new FormData();
      Object.entries(form).forEach(([key, value]) => body.append(key, value));
      body.append('places', where.join());
      body.append('photo', photo.file ? 'new' : 'keep');
      if (photo.file) body.append('image', moving ? photo.file : await shrinkImage(photo.file));
      await api(`/admin/ads${ad ? `/${ad._id}` : ''}`, { method: ad ? 'PUT' : 'POST', body });
      onSaved(ad ? 'Ad updated.' : 'Ad added.');
    } catch (failure) { setError(failure.message); setBusy(false); }
  }
  const face = { ...form, id: 'preview', move: 'picture', title: form.title || 'Your headline', button: form.buttonLabel, to: form.link || '/', shots: photo ? [{ src: photo.url, moving }] : [] };
  return <div className="banner-editor">
    <button type="button" className="back-link plain-button" onClick={onClose}><ArrowLeft size={14}/> Back to moving ads</button>
    <h2>{ad ? 'Edit ad' : 'New ad'}</h2>
    <div className="ad-preview"><Playing ad={face}/></div>
    <form className="listing-form" onSubmit={submit}>
      <PhotoPicker photos={photos} onChange={setPhotos} max={1} moving help="A GIF of 4 MB or less keeps moving. A photo gets a slow camera movement."/>
      <label>Headline<input required maxLength="50" {...field('title')} placeholder="e.g. New steel tubes in Gasabo"/></label>
      <label>Second line (optional)<input maxLength="40" {...field('accent')}/><small>Shown in the slanted style.</small></label>
      <label>Details (optional)<input maxLength="120" {...field('text')} placeholder="One short sentence."/></label>
      <div className="form-row">
        <label>Button words (optional)<input maxLength="24" {...field('buttonLabel')} placeholder="e.g. See the tubes"/></label>
        <label>Button link<input maxLength="500" inputMode="url" autoCapitalize="none" {...field('link')} placeholder="Paste a link"/><small>Open the page on BereProperty and copy its address.</small></label>
      </div>
      <fieldset className="banner-colours"><legend>Colour behind the words</legend>{Object.entries(paints).map(([id, name]) => <label key={id}><input type="radio" name="paint" value={id} checked={form.paint === id} onChange={field('paint').onChange}/><i className={`ad-${id} ad-swatch`}/>{name}</label>)}</fieldset>
      <PlaceList legend="Where it shows" value={where} onChange={setWhere}/>
      <div className="form-row">
        <label>First day (optional)<input type="date" {...field('startsOn')}/><small>Empty means now.</small></label>
        <label>Last day (optional)<input type="date" min={form.startsOn || undefined} {...field('endsOn')}/><small>Empty means until you hide it.</small></label>
      </div>
      {error && <div role="alert" className="form-error">{error}</div>}
      <button className="button-amber" disabled={busy}>{busy ? 'Saving…' : ad ? 'Save ad' : 'Publish ad'}</button>
    </form>
  </div>;
}

// Kinds that wait for something before they appear.
const waiting = { badge: 'Appears when at least one shop has the verified badge.', holiday: 'Appears from 1 December to 7 January.', products: 'Appears when a product with a photo is in stock.' };

export default function AdminAds({ notify }) {
  const { items: market, loading } = useMarket();
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState('');
  const [said, setSaid] = useState('');
  useEffect(() => { if (!said) return undefined; const wait = setTimeout(() => setSaid(''), 3500); return () => clearTimeout(wait); }, [said]);
  const load = () => { setFailed(false); return api('/admin/ads').then(setData).catch(() => setFailed(true)); };
  useEffect(() => { load(); }, []);
  // The list shows every ad there is today, also those only guests or phones see.
  const ready = useMemo(() => everyAd({ market, user: null, occasion: occasionOn(), installable: true, supportPhone }), [market]);

  async function change(id, options, message) {
    setBusy(id);
    try { await api(`/admin/ads/${id}`, options); notify(message); await load(); }
    catch (failure) { notify('', failure.message); }
    finally { setBusy(''); }
  }
  async function save(next, message) {
    const settings = { ...data.settings, ...next }, before = data;
    setData({ ...data, settings }); setBusy('settings');
    try { await api('/admin/ads/settings', { method: 'PUT', body: JSON.stringify(settings) }); setSaid(message || 'Saved.'); }
    catch (failure) { setData(before); notify('', failure.message); }
    finally { setBusy(''); }
  }
  const open = ad => { notify(''); setEditing(ad); };
  if (editing) return <AdForm ad={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={message => { setEditing(null); notify(message); load(); }}/>;
  if (failed) return <LoadFailed onRetry={load}/>;
  if (!data || loading) return <Loading label="Loading moving ads"/>;
  const { items, settings, counts } = data, { on, seconds, off } = settings;
  const flip = (id, name) => save({ off: off.includes(id) ? off.filter(item => item !== id) : [...off, id] }, off.includes(id) ? `${name}: switched on.` : `${name}: switched off.`);
  const Switch = ({ id, name, value, onClick }) => <button type="button" className="admin-switch" role="switch" aria-checked={value} aria-label={name} disabled={busy === 'settings'} onClick={onClick || (() => flip(id, name))}><i/>{value ? 'On' : 'Off'}</button>;
  const kinds = Object.entries(siteAds).map(([kind, name]) => [kind, name, ready.filter(ad => ad.kind === kind)]);
  return <>
    <div className="admin-list-toolbar"><p className="banner-note">Moving ads stand between products and at the end of pages. They change by themselves. The website makes them from real product photos, prices and stock.</p><button type="button" className="admin-add" onClick={() => open('new')}><Plus size={16}/>Add your own</button></div>
    <div className="ad-settings">
      <div><b>All moving ads</b><Switch name="All moving ads" value={on} onClick={() => save({ on: !on }, on ? 'Moving ads are off on the whole website.' : 'Moving ads are on.')}/></div>
      <label><b>Change to the next ad after</b><select value={seconds} disabled={busy === 'settings'} onChange={event => save({ seconds: Number(event.target.value) }, 'Speed saved.')}>{speeds.map(value => <option key={value} value={value}>{value} seconds</option>)}</select></label>
    </div>
    <h2 className="popup-heading">Places</h2>
    <ul className="ad-place-switches">{Object.entries(places).map(([id, name]) => { const open = settings.places[id] !== false; return <li key={id}><span>{name}</span><Switch name={name} value={open} onClick={() => save({ places: { ...settings.places, [id]: !open } }, open ? `No ads here now: ${name}.` : `Ads are back here: ${name}.`)}/></li>; })}</ul>
    <h2 className="popup-heading">Your own ads</h2>
    {!items.length ? <div className="admin-empty"><h2>No ads of your own yet</h2><p>Upload a GIF or a photo, write a headline, and choose where it shows.</p></div> : <ul className="banner-list">{items.map(item => {
      const [status, live] = statusOf(item);
      return <li key={item._id}>
        <span className="banner-thumb"><img src={imageUrl(item.image.url, 280)} alt="" onError={showPlaceholder}/></span>
        <div><b>{item.title} {item.accent}</b><small className={live ? 'is-live' : ''}>{status}</small><small>Seen in {item.shown || 0} visits, button pressed in {item.used || 0}. In {item.places.length} {item.places.length === 1 ? 'place' : 'places'}.</small></div>
        <div className="banner-tools">
          <button type="button" className="admin-action" onClick={() => open(item)}><Pencil size={15}/> Edit</button>
          <button type="button" className="admin-action" disabled={busy === item._id} onClick={() => change(item._id, { method: 'PATCH', body: JSON.stringify({ isActive: !item.isActive }) }, item.isActive ? 'Ad hidden.' : 'Ad turned on.')}>{item.isActive ? <><EyeOff size={15}/> Hide</> : <><Eye size={15}/> Show</>}</button>
          <button type="button" className="admin-action" disabled={busy === item._id} onClick={() => window.confirm(`Delete “${item.title}”? This cannot be undone. Choose Hide to keep it for later.`) && change(item._id, { method: 'DELETE' }, 'Ad deleted.')}><Trash2 size={15}/> Delete</button>
        </div>
      </li>;
    })}</ul>}
    {kinds.map(([kind, name, ads]) => {
      const seen = counts[kind] || {}, single = ads.length === 1 && ads[0].id === kind, kindOn = !off.includes(kind);
      return <section key={kind} className={`ad-kind ${kindOn ? '' : 'is-off'}`}>
        <header><div><h2>{name}</h2><small>{ads.length ? `Seen in ${seen.shown || 0} visits, button pressed in ${seen.used || 0}` : waiting[kind] || 'Not in use today.'}</small></div><Switch id={kind} name={name} value={kindOn}/></header>
        {ads.length > 0 && <div className="ad-library">{ads.map(ad => { const adOn = kindOn && !off.includes(ad.id), where = placesOf(ad, settings); return <div key={ad.id} className={adOn ? '' : 'is-off'}>
          <Playing ad={ad}/>
          <div className="ad-tools"><details><summary>Places: {where.length}</summary><PlaceList legend={`Where “${ad.title}” may show`} value={where} onChange={list => save({ chosen: { ...settings.chosen, [ad.id]: list } })}/></details>{!single && <Switch id={ad.id} name={`${ad.title} ${ad.accent || ''}`} value={adOn}/>}</div>
        </div>; })}</div>}
      </section>;
    })}
    <p className={`ad-said ${said ? 'is-on' : ''}`} role="status">{said}</p>
  </>;
}
