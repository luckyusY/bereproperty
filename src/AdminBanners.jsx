import React, { useEffect, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from './api.js';
import { OwnBanner } from './Banners.jsx';
import { LoadFailed, Loading, showPlaceholder } from './components.jsx';
import { imageUrl, shrinkImage } from './data.js';
import { PhotoPicker } from './SellerPages.jsx';

const blank = { title: '', accent: '', text: '', buttonLabel: '', link: '', colour: 'forest', startsOn: '', endsOn: '' };
const colourNames = { forest: 'Green', amber: 'Amber', blue: 'Blue', clay: 'Clay red' };
// Dates are chosen and shown as days in Rwanda, which is always two hours ahead of UTC.
const dayInRwanda = value => value ? new Date(new Date(value).getTime() + 2 * 3600000).toISOString().slice(0, 10) : '';
const readable = value => new Intl.DateTimeFormat('en-RW', { dateStyle: 'medium', timeZone: 'Africa/Kigali' }).format(new Date(value));

function statusOf(banner) {
  if (!banner.isActive) return ['Hidden', false];
  if (banner.endsAt && new Date(banner.endsAt) < new Date()) return [`Ended ${readable(banner.endsAt)}`, false];
  if (banner.startsAt && new Date(banner.startsAt) > new Date()) return [`Starts ${readable(banner.startsAt)}`, false];
  return [banner.endsAt ? `Showing until ${readable(banner.endsAt)}` : 'Showing now', true];
}

function BannerForm({ banner, onSaved, onClose }) {
  const [form, setForm] = useState(() => banner ? { ...blank, ...Object.fromEntries(Object.keys(blank).filter(key => banner[key] !== undefined).map(key => [key, banner[key]])), startsOn: dayInRwanda(banner.startsAt), endsOn: dayInRwanda(banner.endsAt) } : blank);
  const [photos, setPhotos] = useState(() => banner?.image ? [{ key: banner.image.publicId, ...banner.image }] : []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const field = key => ({ value: form[key], onChange: event => setForm(state => ({ ...state, [key]: event.target.value })) });

  async function submit(event) {
    event.preventDefault();
    if (form.startsOn && form.endsOn && form.endsOn < form.startsOn) return setError('The last day must be after the first day.');
    if (Boolean(form.buttonLabel.trim()) !== Boolean(form.link.trim())) return setError('A button needs both words and a link. Fill in both, or leave both empty.');
    setBusy(true); setError('');
    try {
      const body = new FormData();
      Object.entries(form).forEach(([key, value]) => body.append(key, value));
      const [photo] = photos;
      body.append('photo', !photo ? 'none' : photo.file ? 'new' : 'keep');
      if (photo?.file) body.append('image', await shrinkImage(photo.file));
      await api(`/admin/banners${banner ? `/${banner._id}` : ''}`, { method: banner ? 'PUT' : 'POST', body });
      onSaved(banner ? 'Banner updated.' : 'Banner added.');
    } catch (failure) { setError(failure.message); setBusy(false); }
  }

  return <div className="banner-editor">
    <button type="button" className="back-link plain-button" onClick={onClose}><ArrowLeft size={14}/> Back to banners</button>
    <h2>{banner ? 'Edit banner' : 'New banner'}</h2>
    <div className="banner-preview" inert aria-label="Preview"><OwnBanner banner={{ ...form, title: form.title || 'Your headline', image: photos[0] || null }} active preview/></div>
    <form className="listing-form" onSubmit={submit}>
      <label>Headline<input required maxLength="50" {...field('title')} placeholder="e.g. New sofas this week."/></label>
      <label>Second line (optional)<input maxLength="40" {...field('accent')} placeholder="e.g. Five colours in stock."/><small>Shown in the slanted style.</small></label>
      <label>Details (optional)<textarea maxLength="180" {...field('text')} placeholder="One or two short sentences."/></label>
      <PhotoPicker photos={photos} onChange={setPhotos} max={1} help="One wide photo works best. Avoid photos with writing on them."/>
      <fieldset className="banner-colours"><legend>Colour</legend>{Object.entries(colourNames).map(([id, name]) => <label key={id}><input type="radio" name="colour" value={id} checked={form.colour === id} onChange={field('colour').onChange}/><i className={`own-${id}`}/>{name}</label>)}</fieldset>
      <div className="form-row">
        <label>Button words (optional)<input maxLength="28" {...field('buttonLabel')} placeholder="e.g. See the sofas"/></label>
        <label>Button link<input maxLength="500" inputMode="url" autoCapitalize="none" {...field('link')} placeholder="Paste a link"/><small>Open the product, shop or category on BereProperty and copy its address.</small></label>
      </div>
      <div className="form-row">
        <label>First day (optional)<input type="date" {...field('startsOn')}/><small>Empty means now.</small></label>
        <label>Last day (optional)<input type="date" min={form.startsOn || undefined} {...field('endsOn')}/><small>Empty means until you hide it.</small></label>
      </div>
      {error && <div role="alert" className="form-error">{error}</div>}
      <button className="button-amber" disabled={busy}>{busy ? 'Saving…' : banner ? 'Save banner' : 'Publish banner'}</button>
    </form>
  </div>;
}

export default function AdminBanners({ notify }) {
  const [items, setItems] = useState(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState('');
  const load = () => { setFailed(false); return api('/admin/banners').then(data => setItems(data.items)).catch(() => setFailed(true)); };
  useEffect(() => { load(); }, []);

  async function change(banner, options, message) {
    setBusy(banner._id);
    try { await api(`/admin/banners/${banner._id}`, options); notify(message); await load(); }
    catch (failure) { notify('', failure.message); }
    finally { setBusy(''); }
  }
  const open = banner => { notify(''); setEditing(banner); };
  if (editing) return <BannerForm banner={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={message => { setEditing(null); notify(message); load(); }}/>;
  if (failed) return <LoadFailed onRetry={load}/>;
  if (!items) return <Loading label="Loading banners"/>;
  const showing = items.filter(banner => statusOf(banner)[1]).length;
  return <>
    <div className="admin-list-toolbar"><p className="banner-note">Your banners appear on the home page after the welcome banner, newest first. {showing > 5 ? <b>Only the newest 5 are shown.</b> : null}</p><button type="button" className="admin-add" onClick={() => open('new')}><Plus size={16}/>Add banner</button></div>
    {!items.length ? <div className="admin-empty"><h2>No banners yet</h2><p>Announce new stock, an offer or a holiday message.</p></div> : <ul className="banner-list">{items.map(banner => {
      const [status, live] = statusOf(banner);
      return <li key={banner._id}>
        <span className={`banner-thumb own-${banner.colour}`}>{banner.image && <img src={imageUrl(banner.image.url, 280)} alt="" onError={showPlaceholder}/>}</span>
        <div><b>{banner.title} {banner.accent}</b><small className={live ? 'is-live' : ''}>{status}</small></div>
        <div className="banner-tools">
          <button type="button" className="admin-action" onClick={() => open(banner)}><Pencil size={15}/> Edit</button>
          <button type="button" className="admin-action" disabled={busy === banner._id} onClick={() => change(banner, { method: 'PATCH', body: JSON.stringify({ isActive: !banner.isActive }) }, banner.isActive ? 'Banner hidden.' : 'Banner turned on.')}>{banner.isActive ? <><EyeOff size={15}/> Hide</> : <><Eye size={15}/> Show</>}</button>
          <button type="button" className="admin-action" disabled={busy === banner._id} onClick={() => window.confirm(`Delete “${banner.title}”? This cannot be undone. Choose Hide to keep it for later.`) && change(banner, { method: 'DELETE' }, 'Banner deleted.')}><Trash2 size={15}/> Delete</button>
        </div>
      </li>;
    })}</ul>}
  </>;
}
