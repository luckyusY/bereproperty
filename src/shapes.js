import { colours } from './data.js';
import { isFront } from './straighten.js';

// Works out, from a listing's own words and measurements, whether it can be shown in 3D and at what size.
const furniture = 'Furniture & Fixtures';
const accessories = /\b(sheets?|covers?|lamps?|lights?|cloths?|mattress(es)?|handles?|hinges?|locks?|hooks?|fittings?|bedside|set)\b/i;
const shapes = [
  ['wardrobe', /\bw[ao]r?drobes?\b/i],
  ['bed', /\bbeds?\b/i, furniture],
  ['tv', /\btv (stand|unit)s?\b/i, furniture],
  ['cabinet', /\b(gas stand|cabinets?|sideboards?)\b/i, furniture],
  ['desk', /\b(office (table|desk)|desk)s?\b/i, furniture],
  ['pipe', /\bcopper pipes?\b/i, 'HVAC & Ventilation'],
];

export function shapeOf(product) {
  if (accessories.test(product.name)) return null;
  return shapes.find(([, words, category]) => words.test(product.name) && (!category || product.category === category))?.[0] || null;
}

const number = '(\\d+(?:[.,]\\d+)?)';
const sizes = new RegExp(`${number}\\s*(cm|m)?\\s*[x×*]\\s*${number}\\s*(cm|m)?(?:\\s*[x×*]\\s*${number}\\s*(cm|m)?)?`, 'i');
const sensible = value => value >= 0.02 && value <= 10 ? value : undefined;
const metres = (value, unit) => sensible(parseFloat(String(value).replace(',', '.')) / (unit?.toLowerCase() === 'cm' ? 100 : 1));

// Width, depth and height in metres. Anything the shop has not stated stays undefined.
export function sizeOf(product, shape = shapeOf(product)) {
  const given = product.size || {};
  if (given.width || given.depth || given.height) return { w: sensible(given.width / 100), d: sensible(given.depth / 100), h: sensible(given.height / 100) };
  const spec = Object.fromEntries((product.specs || []).map(([label, value]) => [String(label).toLowerCase(), String(value)]));
  const single = value => { const found = value?.match(new RegExp(`${number}\\s*(cm|m)\\b`, 'i')); return found ? metres(found[1], found[2]) : undefined; };
  if (spec.length && spec.width) return { w: single(spec.length), d: single(spec.width), h: single(spec.height) };
  const found = (spec.size || spec['bed size'] || product.name).match(sizes);
  const unit = found && (found[6] || found[4] || found[2]);
  if (!unit) return {};
  const [a, b, c] = [found[1], found[3], found[5]].map(value => value && metres(value, unit));
  if (c) return { w: a, d: b, h: c };
  if (shape === 'bed' || shape === 'desk') return { w: a, d: b };
  return shape === 'wardrobe' ? { w: a, h: b } : {};
}

// Where the front, side and top of a product are on its own photo, as shares of the picture:
// top left, top right, bottom right, bottom left. Shops mark the front of new products themselves.
const fronts = {
  'wardrobe-brown': { front: [0.1213, 0.1678, 0.9057, 0.0289, 0.8383, 0.9522, 0.1826, 0.74] },
  'wardrobe-white': { front: [0.2411, 0, 0.9387, 0.1689, 0.9644, 0.8022, 0.2332, 0.9889] },
  yxzclsesx7v2ufldtqso: { front: [0.1787, 0.1206, 0.8327, 0.0974, 0.8289, 0.8983, 0.1996, 0.8823] },
  'gas-stand-cabinet': { feet: 0.06, front: [0.1506, 0.3593, 0.9137, 0.2799, 0.8052, 0.591, 0.2068, 0.7838], side: [0.0482, 0.2722, 0.1486, 0.3624, 0.1928, 0.7776, 0.1104, 0.6656], top: [0.0442, 0.2691, 0.759, 0.2348, 0.9257, 0.2753, 0.1506, 0.3577] },
};
// Not simple boxes, so these are drawn. Each drawing was checked against this photo, and only this photo.
const drawn = { 'bed-upholstered': { shape: 'bed' }, 'office-table': { shape: 'desk', top: [0.0444, 0.3911, 0.6341, 0.3278, 0.9185, 0.38, 0.2548, 0.5056] }, 'tv-stand': { shape: 'tv' } };

const photosOf = product => (product.images?.length ? product.images.map(image => image?.url || image) : [product.image]).filter(url => typeof url === 'string');
const nameOf = url => url.split('/').pop().split('.')[0];

// 3D is only offered when it can be true to the product: the shop's own photo on its real measurements, or a drawing checked against the photo.
export function view3d(product) {
  const size = sizeOf(product), photos = photosOf(product);
  if (!size.w) return null;
  const marked = product.front && isFront(product.front.points) && photos.find(url => url.includes(product.front.photo));
  if (marked && size.h) return { shape: 'photo', size, photo: marked, front: product.front.points };
  for (const url of photos) {
    const name = nameOf(url);
    if (fronts[name] && size.h) return { shape: 'photo', size, photo: url, ...fronts[name] };
    if (drawn[name]) return { size, photo: url, ...drawn[name] };
  }
  return null;
}

export const cm = metresValue => `${Math.round(metresValue * 100)} cm`;

const inches = option => { const [a, b] = option.split('/').map(parseFloat); return b ? a / b : a; };
const shopOf = product => (product.seller || product.store || {}).slug;
function rangeOf(product) {
  const [base, option] = product.name.split(' — ').map(part => part.trim());
  if (option && colours[option.toLowerCase()]) return { by: 'colour', key: base.toLowerCase(), option };
  // The size is everything from the first number on: "Copper pipe 1/2", "Galvanized steel tube 40x40x2 mm".
  const words = product.name.split(/\s+/), start = words.findIndex(word => /\d/.test(word));
  return start >= 2 && /^\d/.test(words[start]) ? { by: 'size', key: words.slice(0, start).filter(word => word !== '—').join(' ').toLowerCase(), option: words.slice(start).join(' ') } : null;
}

export const familyOf = product => { const range = rangeOf(product); return range ? `${shopOf(product)}|${range.by}|${range.key}` : String(product.id); };
// One of each product first, then its other sizes and colours, so a list does not open with the same photo five times.
export function spread(items) {
  const families = new Map();
  items.forEach(item => { const key = familyOf(item); families.set(key, [...(families.get(key) || []), item]); });
  const queues = [...families.values()], mixed = [];
  while (mixed.length < items.length) queues.forEach(queue => queue.length && mixed.push(queue.shift()));
  return mixed;
}

// The same product from the same shop in other colours or sizes: "Wardrobe — Brown" and "Wardrobe — White", or "Copper pipe 1/2" and "Copper pipe 3/4".
export function siblingsOf(product, market) {
  const range = rangeOf(product);
  if (!range) return null;
  const items = [product, ...market.filter(item => String(item.id) !== String(product.id) && shopOf(item) === shopOf(product))].map(item => ({ item, ...rangeOf(item) })).filter(other => other.key === range.key && other.by === range.by);
  if (items.length < 2) return null;
  return { by: range.by, items: items.sort(range.by === 'size' ? (a, b) => inches(a.option) - inches(b.option) : (a, b) => a.option.localeCompare(b.option)) };
}
