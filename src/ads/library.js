import { cutOf } from '../badges.js';
import { photoOf } from '../components.jsx';
import { money, slugify, whatsappUrl } from '../data.js';
import { familyOf, siblingsOf, sizeOf, spread } from '../shapes.js';

// Every ad is made here, from what is true at this moment: real photos, real prices, real stock. A product that sells out takes its ad away with it, and a new product brings its own.
const photosOf = product => (product.images?.length ? product.images.map(image => typeof image === 'string' ? image : image.url) : [photoOf(product)]).filter(Boolean);
const shopOf = product => product.seller || product.store || {};
const capital = text => text.charAt(0).toUpperCase() + text.slice(1);
const paintsInTurn = ['forest', 'sand', 'blue', 'clay', 'amber', 'teal', 'ink'];

function productAds(market) {
  const ready = market.filter(item => item.stock > 0 && photoOf(item)), done = new Set(), ads = [], nameOf = item => `${shopOf(item).name}|${item.name.toLowerCase()}`;
  for (const first of ready) {
    // The same product listed twice by one shop gets one ad, from the listing with the most photos.
    const name = nameOf(first), product = ready.filter(item => nameOf(item) === name).sort((a, b) => photosOf(b).length - photosOf(a).length)[0], family = familyOf(product);
    if (done.has(family) || done.has(name)) continue;
    done.add(family); done.add(name);
    const range = siblingsOf(product, ready), items = range ? range.items : [{ item: product }];
    const prices = items.map(({ item }) => item.price), from = money(Math.min(...prices)), shop = shopOf(product).name || 'a local shop';
    const title = capital(range ? product.name.split(range.by === 'colour' ? ' — ' : /\s(?=\d)/)[0] : product.name.replace(/ — /g, ', '));
    const size = sizeOf(product), photos = photosOf(product), cut = cutOf(product) > 0;
    const base = { id: `p-${slugify(range ? family.split('|').slice(1).join('-') : `${title}-${String(product.id).slice(-4)}`)}`, kind: 'products', family, words: product.name, category: product.category, title, paint: paintsInTurn[ads.length % paintsInTurn.length] };
    if (range?.by === 'colour' && items.length >= 3) ads.push({ ...base, move: 'colours', accent: `${items.length} colours`, text: `From ${from} at ${shop}.`, button: 'Choose a colour', to: `/products/${product.id}`, shots: items.map(({ item, option }) => ({ src: photoOf(item), label: option, price: money(item.price) })) });
    else if (range) ads.push({ ...base, move: 'reel', accent: `${items.length} ${range.by === 'colour' ? 'colours' : 'sizes'} in stock`, text: `From ${from} at ${shop}.`, button: range.by === 'colour' ? 'Choose a colour' : 'Choose a size', to: `/products/${product.id}`, shots: items.map(({ item, option }) => ({ src: photosOf(item).at(range.by === 'size' ? -1 : 0), label: option, price: money(item.price) })) });
    else ads.push({ ...base, move: cut ? 'cut' : photos.length > 2 ? 'reel' : size?.w && size?.h ? 'size' : ads.length % 2 ? 'light' : 'reel', accent: money(product.price), text: cut ? `Before: ${money(product.wasPrice)}. Sold by ${shop}.` : `Sold by ${shop}${product.unit && product.unit !== 'piece' ? `, price for one ${product.unit}` : ''}.`, button: 'See it', to: `/products/${product.id}`, size, was: product.wasPrice, price: product.price, shots: photos.slice(0, 6).map(src => ({ src })) });
  }
  return ads;
}

function siteAdsNow({ market, user, occasion, installable, supportPhone }) {
  const ready = market.filter(item => item.stock > 0 && photoOf(item)), home = ready.filter(item => /sofa|bed\b|table|wardrobe/i.test(item.name)), show = home[0] || ready[0], guest = !user;
  if (!show) return [];
  const list = [
    { id: 'order', kind: 'order', move: 'order', paint: 'forest', title: 'Order on WhatsApp', text: 'Press send and the shop answers you. No account needed.', button: 'Choose a product', to: '/shop', product: show, at: ['home2', 'list', 'saved', 'pages', 'store'] },
    { id: 'wall', kind: 'wall', move: 'wall', paint: 'ink', title: `${ready.length} products`, accent: 'from shops in Kigali', text: 'Compare prices, then ask the shop.', button: 'See them all', to: '/shop', shots: ready.map(item => ({ src: photoOf(item) })), at: ['basket', 'saved', 'account', 'pages'] },
    { id: 'heart', kind: 'heart', move: 'heart', paint: 'sand', title: 'Save what you like', text: 'Press the heart. We tell you when the price goes down.', button: 'See saved', to: '/saved', product: home.find(item => /sofa/i.test(item.name)) || show, at: ['list', 'listend', 'store'] },
  ];
  if (guest) list.push({ id: 'sell', kind: 'sell', move: 'camera', paint: 'clay', title: 'Take a photo.', accent: 'Sell it here.', text: 'Open your shop on your phone. Buyers order on WhatsApp.', button: 'Open your shop', to: '/sign-up?role=seller', product: ready.find(item => /table|desk|cabinet/i.test(item.name)) || show, at: ['home2', 'home3', 'listend', 'pages', 'account'] });
  const checked = ready.filter(item => shopOf(item).verified), names = new Set(checked.map(item => shopOf(item).name));
  if (checked.length) list.push({ id: 'badge', kind: 'badge', move: 'badge', paint: 'blue', title: 'Look for this badge', text: `We checked ${names.size === 1 ? 'this shop' : `these ${names.size} shops`}: ${[...names].slice(0, 2).join(', ')}.`, button: 'Visit the shop', to: `/stores/${shopOf(checked[0]).slug || slugify([...names][0])}`, product: checked[0], at: ['home3', 'listend', 'product', 'pages'] });
  if (installable) list.push({ id: 'app', kind: 'app', move: 'app', paint: 'teal', title: 'BereProperty on your phone', text: 'Opens like an app and takes almost no space.', button: 'Add it', action: 'install', product: show, at: ['home3', 'account', 'pages', 'saved'] });
  if (occasion?.id === 'christmas') list.push({ id: 'holiday', kind: 'holiday', move: 'holiday', paint: 'clay', first: true, title: 'Merry Christmas', accent: 'Noheli nziza', text: 'Give something for the home this year.', button: 'Choose a gift', to: '/shop', shots: spread(home).slice(0, 4).map(item => ({ src: photoOf(item) })), at: ['home1', 'home2', 'listend', 'basket', 'saved'] });
  if (occasion?.id === 'newyear') list.push({ id: 'holiday', kind: 'holiday', move: 'holiday', paint: 'blue', first: true, title: 'Happy New Year', accent: 'Umwaka mushya muhire', text: 'Start the year with something new for your home or work.', button: 'See all products', to: '/shop', shots: spread(home).slice(0, 4).map(item => ({ src: photoOf(item) })), at: ['home1', 'home2', 'listend', 'basket', 'saved'] });
  if (supportPhone && ready.length < 60) list.push({ id: 'wall-ask', kind: 'wall', move: 'wall', paint: 'forest', title: 'Can’t find it?', text: 'Tell us what you need and we will ask the shops.', button: 'Ask on WhatsApp', to: whatsappUrl(supportPhone, 'Hello BereProperty, I am looking for: '), shots: ready.map(item => ({ src: photoOf(item) })), at: ['listend', 'product'] });
  return list.filter(ad => ad.move !== 'holiday' || ad.shots.length);
}

// An ad an administrator made, with a photo or a GIF.
export const ownAd = item => ({ ...item, id: item._id, own: true, kind: 'own', move: 'picture', first: true, button: item.buttonLabel, to: item.link, shots: item.image ? [{ src: item.image.url, moving: item.image.moving }] : [], at: item.places || [] });

const PRODUCT_PLACES = ['home1', 'home2', 'home3', 'list', 'listend', 'product', 'basket', 'saved', 'account'];
export function everyAd(facts) { return [...(facts.own || []).map(ownAd), ...siteAdsNow(facts), ...productAds(facts.market).map(ad => ({ ...ad, at: PRODUCT_PLACES }))]; }
export function placesOf(ad, settings) { return ad.own ? ad.at : settings.chosen[ad.id] || settings.chosen[ad.kind] || ad.at; }
export function allowed(ad, settings) { return !settings.off.includes(ad.id) && !settings.off.includes(ad.kind); }

// The ads for one place, mixed so that two about products are followed by one about the site. "avoid" holds the products already on the page: an ad for something right beside it is noise.
export function adsFor(place, facts, settings, avoid = [], seed = 0) {
  const there = new Set(avoid.map(familyOf));
  if (!settings.on || settings.places[place] === false) return [];
  const fits = everyAd(facts).filter(ad => allowed(ad, settings) && placesOf(ad, settings).includes(place) && !there.has(ad.family));
  const turn = list => list.length ? [...list.slice(seed % list.length), ...list.slice(0, seed % list.length)] : [];
  const first = fits.filter(ad => ad.first), goods = turn(fits.filter(ad => !ad.first && ad.kind === 'products')), site = turn(fits.filter(ad => !ad.first && ad.kind !== 'products')), mixed = [...first];
  while (goods.length || site.length) mixed.push(...goods.splice(0, 2), ...site.splice(0, 1));
  return mixed;
}
