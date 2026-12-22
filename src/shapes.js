import { colours } from './data.js';

// Works out, from a listing's own words and measurements, whether it can be drawn in 3D and at what size.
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

export function view3d(product) {
  const shape = shapeOf(product);
  const size = sizeOf(product, shape);
  if (!shape && !(size.w && size.d && size.h)) return null;
  const spec = (product.specs || []).find(([label]) => /^colou?r$/i.test(label))?.[1];
  return { shape: shape || 'box', size, colour: (spec || product.name.split(' — ')[1] || '').trim().toLowerCase(), inch: shape === 'pipe' ? product.name.match(/\d+\/\d+|\d+(?=\s*(?:"|in))/)?.[0] : undefined };
}

export const cm = metresValue => `${Math.round(metresValue * 100)} cm`;

const inches = option => { const [a, b] = option.split('/').map(parseFloat); return b ? a / b : a; };
const shopOf = product => (product.seller || product.store || {}).slug;
function rangeOf(product) {
  const [base, option] = product.name.split(' — ').map(part => part.trim());
  if (option && colours[option.toLowerCase()]) return { by: 'colour', key: base.toLowerCase(), option };
  const words = product.name.split(/\s+/), rest = words.slice(2).join(' ').replace(/^—\s*/, '');
  return /^\d/.test(rest) && !/\d/.test(words[0] + words[1]) ? { by: 'size', key: `${words[0]} ${words[1]}`.toLowerCase(), option: rest } : null;
}

// The same product from the same shop in other colours or sizes: "Wardrobe — Brown" and "Wardrobe — White", or "Copper pipe 1/2" and "Copper pipe 3/4".
export function siblingsOf(product, market) {
  const range = rangeOf(product);
  if (!range) return null;
  const items = [product, ...market.filter(item => String(item.id) !== String(product.id) && shopOf(item) === shopOf(product))].map(item => ({ item, ...rangeOf(item) })).filter(other => other.key === range.key && other.by === range.by);
  if (items.length < 2) return null;
  return { by: range.by, items: items.sort(range.by === 'size' ? (a, b) => inches(a.option) - inches(b.option) : (a, b) => a.option.localeCompare(b.option)) };
}
