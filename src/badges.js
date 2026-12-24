import { colours, isLow, money } from './data.js';
import { shapeOf, siblingsOf, sizeOf } from './shapes.js';

// What a product card may say. Every badge is worked out from the shop's own numbers, so none can be bought or made up.
// Only "Our pick" is chosen, by an administrator.
const DAY = 864e5;
const today = time => Math.floor((new Date(time).getTime() + 2 * 36e5) / DAY);
const brief = amount => amount >= 1e6 ? `${(amount / 1e6).toFixed(amount % 1e6 ? 1 : 0)}M` : amount.toLocaleString('en-US');

// The server only sends an old price that stood for a week, and "popular" when five visitors asked about it lately.
export const cutOf = product => product.wasPrice > product.price ? product.wasPrice - product.price : 0;
// The cheapest of at least three pieces of the same kind. Only known when the whole market is loaded.
function isCheapest(product, { items = [], complete } = {}) {
  const kind = complete && shapeOf(product);
  if (!kind || kind === 'pipe') return false;
  const prices = items.filter(item => item.stock > 0 && shapeOf(item) === kind).map(item => item.price);
  return prices.length >= 3 && product.price === Math.min(...prices) && prices.filter(price => price === product.price).length < prices.length / 2;
}

// The labels on the photo, most urgent first, two at most.
export function labelsOf(product, market, now = Date.now()) {
  if (product.stock <= 0) return [{ kind: 'out', text: 'Sold out', words: 'Sold out' }];
  const labels = [], cut = cutOf(product), age = today(now) - today(product.createdAt || 0);
  if (isLow(product)) labels.push(product.stock === 1 ? { kind: 'low', text: 'Last one', words: 'Only one left' } : { kind: 'low', text: `${product.stock} left`, words: `Only ${product.stock} left` });
  if (cut) labels.push({ kind: 'cut', text: `${brief(cut)} less`, words: `The price went down by ${money(cut)}` });
  if (product.picked) labels.push({ kind: 'pick', text: 'Our pick', words: 'Recommended by BereProperty' });
  if (product.popular) labels.push({ kind: 'hot', text: 'Popular', words: 'Popular: several buyers asked about it lately' });
  if (age < 7) labels.push(age < 1 ? { kind: 'new', text: 'New today', words: 'New today' } : { kind: 'new', text: 'New', words: 'New this week' });
  if (isCheapest(product, market)) labels.push({ kind: 'best', text: 'Lowest price', words: 'The lowest price of its kind here' });
  return labels.slice(0, 2);
}

// The one line under the name: the choices there are, the size, or how much is in stock.
export function factOf(product, { items = [] } = {}) {
  if (product.stock <= 0) return { kind: 'out', text: 'Ask when it is back' };
  const range = siblingsOf(product, items), choices = range?.items.filter(({ item }) => item.stock > 0) || [];
  if (choices.length > 1) return range.by === 'size' ? { kind: 'sizes', text: `${choices.length} sizes` } : { kind: 'colours', text: `${choices.length} colours`, dots: choices.slice(0, 5).map(({ option }) => colours[option.toLowerCase()][0]) };
  const { w, d, h } = sizeOf(product), sides = [w, d, h].filter(Boolean).map(side => Math.round(side * 100));
  if (sides.length > 1 && !/\d\s*(cm|m)?\s*[x×*]\s*\d/i.test(product.name)) return { kind: 'size', text: `${sides.join(' × ')} cm` };
  if (product.stock >= 100) return { kind: 'plenty', text: product.stock < 1e5 ? `${product.stock.toLocaleString('en-US')} in stock` : 'Large stock' };
  return { kind: 'stock', text: 'In stock' };
}
