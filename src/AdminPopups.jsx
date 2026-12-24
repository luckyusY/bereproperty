import React, { useEffect, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import { api } from './api.js';
import { LoadFailed, Loading, showPlaceholder } from './components.jsx';
import { imageUrl, shrinkImage } from './data.js';
import { PhotoPicker } from './SellerPages.jsx';
import { audiences, effects, forms, moments, oftens, pages, pictures, tones } from './popups/looks.js';
import { greetingFor, groups } from './popups/news.js';
import PopupCard from './popups/PopupCard.jsx';

const blank = { title: '', accent: '', text: '', buttonLabel: '', link: '', picture: 'gift', tone: 'forest', effect: 'none', form: 'card', page: 'all', audience: 'all', moment: 'soon', often: 'once', countdownOn: '', countdownLabel: '', startsOn: '', endsOn: '' };
// Dates are chosen and shown as days in Rwanda, which is always two hours ahead of UTC.
const dayInRwanda = value => value ? new Date(new Date(value).getTime() + 2 * 3600000).toISOString().slice(0, 10) : '';
const readable = value => new Intl.DateTimeFormat('en-RW', { dateStyle: 'medium', timeZone: 'Africa/Kigali' }).format(new Date(value));
const midnight = day => day ? Date.parse(`${day}T00:00:00+02:00`) : 0;
const tryIt = item => window.dispatchEvent(new CustomEvent('bere-try-popup', { detail: item }));
const asCard = (form, photo) => ({ ...form, id: 'trial', button: form.buttonLabel, photo: photo?.url || '', countdown: midnight(form.countdownOn) });

function statusOf(item) {
  if (!item.isActive) return ['Hidden', false];
  if (item.endsAt && new Date(item.endsAt) < new Date()) return [`Ended ${readable(item.endsAt)}`, false];
  if (item.startsAt && new Date(item.startsAt) > new Date()) return [`Starts ${readable(item.startsAt)}`, false];
  return [item.endsAt ? `Showing until ${readable(item.endsAt)}` : 'Showing now', true];
}

function PopupForm({ popup, onSaved, onClose }) {
  const [form, setForm] = useState(() => popup ? { ...blank, ...Object.fromEntries(Object.keys(blank).filter(key => popup[key] !== undefined).map(key => [key, popup[key]])), startsOn: dayInRwanda(popup.startsAt), endsOn: dayInRwanda(popup.endsAt), countdownOn: dayInRwanda(popup.countdownTo) } : blank);
  const [photos, setPhotos] = useState(() => popup?.image ? [{ key: popup.image.publicId, ...popup.image }] : []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const field = key => ({ value: form[key], onChange: event => setForm(state => ({ ...state, [key]: event.target.value })) });
  const choice = (key, label, options, help) => <label>{label}<select {...field(key)}>{Object.entries(options).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>{help && <small>{help}</small>}</label>;
  const card = asCard({ ...form, title: form.title || 'Your headline' }, photos[0]);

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
      await api(`/admin/popups${popup ? `/${popup._id}` : ''}`, { method: popup ? 'PUT' : 'POST', body });
      onSaved(popup ? 'Pop-up updated.' : 'Pop-up added.');
    } catch (failure) { setError(failure.message); setBusy(false); }
  }

  return <div className="banner-editor popup-editor">
    <button type="button" className="back-link plain-button" onClick={onClose}><ArrowLeft size={14}/> Back to pop-ups</button>
    <h2>{popup ? 'Edit pop-up' : 'New pop-up'}</h2>
    <div className="popup-desk">
      <form className="listing-form" onSubmit={submit}>
        <label>Headline<input required maxLength="60" {...field('title')} placeholder="e.g. New steel tubes in Gasabo"/></label>
        <label>Second line (optional)<input maxLength="40" {...field('accent')}/><small>Shown in the slanted style.</small></label>
        <label>Details (optional)<textarea maxLength="240" rows="3" {...field('text')} placeholder="One or two short sentences."/></label>
        <div className="form-row">
          <label>Button words (optional)<input maxLength="28" {...field('buttonLabel')} placeholder="e.g. See the tubes"/></label>
          <label>Button link<input maxLength="500" inputMode="url" autoCapitalize="none" {...field('link')} placeholder="Paste a link"/><small>Open the page on BereProperty and copy its address.</small></label>
        </div>
        <fieldset className="popup-pictures"><legend>Picture</legend><div>{Object.entries(pictures).map(([id, name]) => <label key={id} title={name}><input type="radio" name="picture" value={id} checked={!photos.length && form.picture === id} onChange={event => { setPhotos([]); field('picture').onChange(event); }}/><img src={`/graphics/${id}.webp`} width="84" height="80" alt={name} loading="lazy"/></label>)}</div></fieldset>
        <PhotoPicker photos={photos} onChange={setPhotos} max={1} help="Or use your own photo in place of the picture."/>
        <fieldset className="banner-colours"><legend>Colour</legend>{Object.entries(tones).map(([id, name]) => <label key={id}><input type="radio" name="tone" value={id} checked={form.tone === id} onChange={field('tone').onChange}/><i className={`paint-${id}`}/>{name}</label>)}</fieldset>
        <div className="form-row">{choice('effect', 'Movement', effects)}{choice('form', 'Shape', forms)}</div>
        <div className="form-row">{choice('page', 'Where', pages)}{choice('audience', 'For whom', audiences)}</div>
        <div className="form-row">{choice('moment', 'When', moments)}{choice('often', 'How often for each person', oftens)}</div>
        <div className="form-row">
          <label>First day (optional)<input type="date" {...field('startsOn')}/><small>Empty means now.</small></label>
          <label>Last day (optional)<input type="date" min={form.startsOn || undefined} {...field('endsOn')}/><small>Empty means until you hide it.</small></label>
        </div>
        <div className="form-row">
          <label>Count down to (optional)<input type="date" {...field('countdownOn')}/><small>It counts to the start of that day.</small></label>
          <label>Words above the countdown<input maxLength="40" {...field('countdownLabel')} placeholder="e.g. Our market opens in"/></label>
        </div>
        {error && <div role="alert" className="form-error">{error}</div>}
        <button className="button-amber" disabled={busy}>{busy ? 'Saving…' : popup ? 'Save pop-up' : 'Publish pop-up'}</button>
      </form>
      <div className="popup-look"><div inert><PopupCard key={`${form.picture}${form.tone}${form.effect}${photos[0]?.key || ''}`} item={{ ...card, id: 'preview' }}/></div><button type="button" className="admin-action" onClick={() => tryIt(card)}><Play size={15}/> Try it on this page</button></div>
    </div>
  </div>;
}

// Each ready-made group, with something to look at.
const examples = {
  saved: { title: 'The price went down', text: 'Office Table now costs RWF 120,000. It was RWF 150,000 when you saved it.', button: 'See it', picture: 'heart', tone: 'forest' },
  basket: { title: 'Your basket is ready to send', text: '2 products, RWF 260,000. The order is already written: you only press send in WhatsApp.', button: 'See my basket', picture: 'basket', tone: 'amber' },
  fresh: { title: '3 new products since your last visit', text: 'The names of the newest products come here.', button: 'See what is new', picture: 'shop', tone: 'amber' },
  install: { title: 'Put BereProperty on your phone', text: 'It opens from your home screen like an app, and takes almost no space.', button: 'Add it', picture: 'phone', tone: 'forest' },
  verify: { title: 'Get the verified badge', text: 'Buyers see a green tick beside the name of a shop we checked.', button: 'Ask for it', picture: 'tag', tone: 'forest' },
};
const example = group => group === 'greeting' ? { ...(greetingFor() || greetingFor(Date.UTC(new Date().getUTCFullYear(), 11, 25))), form: 'window', link: '' } : { id: `trial-${group}`, form: 'card', ...examples[group] };

export default function AdminPopups({ notify }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState('');
  const load = () => { setFailed(false); return api('/admin/popups').then(setData).catch(() => setFailed(true)); };
  useEffect(() => { load(); }, []);

  async function change(id, options, message) {
    setBusy(id);
    try { await api(`/admin/popups/${id}`, options); notify(message); await load(); }
    catch (failure) { notify('', failure.message); }
    finally { setBusy(''); }
  }
  const open = popup => { notify(''); setEditing(popup); };
  if (editing) return <PopupForm popup={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={message => { setEditing(null); notify(message); load(); }}/>;
  if (failed) return <LoadFailed onRetry={load}/>;
  if (!data) return <Loading label="Loading pop-ups"/>;
  const { items, off } = data;
  return <>
    <div className="admin-list-toolbar"><p className="banner-note">One pop-up opens at a time, and nobody sees more than two in one visit. They never open while someone is typing or ordering.</p><button type="button" className="admin-add" onClick={() => open('new')}><Plus size={16}/>Add pop-up</button></div>
    <h2 className="popup-heading">Your pop-ups</h2>
    {!items.length ? <div className="admin-empty"><h2>No pop-ups of your own yet</h2><p>Tell visitors about new stock, an event or a holiday.</p></div> : <ul className="banner-list">{items.map(item => {
      const [status, live] = statusOf(item);
      return <li key={item._id}>
        <span className={`banner-thumb paint-${item.tone}`}><img className={item.image ? '' : 'is-clay'} src={item.image ? imageUrl(item.image.url, 280) : `/graphics/${item.picture}.webp`} alt="" onError={showPlaceholder}/></span>
        <div><b>{item.title} {item.accent}</b><small className={live ? 'is-live' : ''}>{status}</small><small>Shown {item.shown || 0} times, button pressed {item.used || 0}, closed {item.closed || 0}</small></div>
        <div className="banner-tools">
          <button type="button" className="admin-action" onClick={() => tryIt({ ...asCard({ ...blank, ...item }, item.image), countdown: item.countdownTo ? Date.parse(item.countdownTo) : 0 })}><Play size={15}/> Try it</button>
          <button type="button" className="admin-action" onClick={() => open(item)}><Pencil size={15}/> Edit</button>
          <button type="button" className="admin-action" disabled={busy === item._id} onClick={() => change(item._id, { method: 'PATCH', body: JSON.stringify({ isActive: !item.isActive }) }, item.isActive ? 'Pop-up hidden.' : 'Pop-up turned on.')}>{item.isActive ? <><EyeOff size={15}/> Hide</> : <><Eye size={15}/> Show</>}</button>
          <button type="button" className="admin-action" disabled={busy === item._id} onClick={() => window.confirm(`Delete “${item.title}”? This cannot be undone. Choose Hide to keep it for later.`) && change(item._id, { method: 'DELETE' }, 'Pop-up deleted.')}><Trash2 size={15}/> Delete</button>
        </div>
      </li>;
    })}</ul>}
    <h2 className="popup-heading">Ready-made pop-ups</h2>
    <p className="banner-note">The website writes these itself, from real prices and stock.</p>
    <ul className="banner-list">{Object.entries(groups).map(([group, [name, text]]) => {
      const on = !off.includes(group), sample = example(group);
      return <li key={group} className={on ? '' : 'is-off'}>
        <span className={`banner-thumb paint-${sample.tone}`}><img className="is-clay" src={`/graphics/${sample.picture}.webp`} alt=""/></span>
        <div><b>{name}</b><small>{text}</small></div>
        <div className="banner-tools">
          <button type="button" className="admin-action" onClick={() => tryIt(sample)}><Play size={15}/> Try it</button>
          <button type="button" className="admin-switch" role="switch" aria-checked={on} aria-label={name} disabled={busy === 'ready-made'} onClick={() => change('ready-made', { method: 'PUT', body: JSON.stringify({ off: on ? [...off, group] : off.filter(item => item !== group) }) }, on ? `${name}: switched off.` : `${name}: switched on.`)}><i/>{on ? 'On' : 'Off'}</button>
        </div>
      </li>;
    })}</ul>
  </>;
}
