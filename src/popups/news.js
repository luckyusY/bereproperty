import { dayInKigali, startOfDay } from '../festive/calendar.js';
import { money } from '../data.js';

// The pop-ups that write themselves. Each one is only made when it is true at this moment for this person.
// The admin can switch off any group; the names here are the same as in the admin page.
export const groups = {
  greeting: ['Christmas and New Year greetings', '24 to 26 December, the countdown on 31 December, and 1 to 3 January. Once for each person.'],
  saved: ['News about saved products', 'When the price of a saved product goes down, it is back in stock, or it is almost sold out.'],
  basket: ['Basket reminder', 'On computers, when someone leaves the page with products in the basket.'],
  fresh: ['New products', 'For people who come back, when shops added products since their last visit.'],
  install: ['Install the app', 'On phones, from the second visit.'],
  verify: ['Verified badge', 'For sellers who have not asked for it yet.'],
};

const FACTS = 'bereproperty-saved-facts';
export const savedFacts = () => { try { return JSON.parse(localStorage.getItem(FACTS)) || {}; } catch { return {}; } };
// The price and stock of a product when it was saved, or when its last news was shown.
export function noteSaved(products, now = true) {
  const facts = savedFacts();
  products.forEach(product => { if (now || !facts[product.id]) facts[product.id] = { price: product.price, stock: product.stock }; });
  try { localStorage.setItem(FACTS, JSON.stringify(facts)); } catch {}
}

export function greetingFor(now = Date.now()) {
  const day = dayInKigali(now), date = new Date(day * 864e5), year = date.getUTCFullYear(), month = date.getUTCMonth() + 1, today = date.getUTCDate();
  if (month === 12 && today >= 24 && today <= 26) return { id: `greeting-christmas-${year}`, title: 'Merry Christmas', accent: 'Noheli nziza', text: 'Warm wishes from BereProperty to you and your home.', button: 'Choose a gift', link: '/shop', picture: 'noel', tone: 'night', effect: 'lights' };
  if (month === 12 && today === 31) return { id: `greeting-eve-${year}`, title: `Goodbye ${year}`, accent: `Hello ${year + 1}`, text: 'Leave this page open at midnight for our fireworks.', countdown: startOfDay(day + 1), countdownLabel: `${year + 1} starts in`, picture: year === 2026 ? 'year' : 'home', tone: 'night', effect: 'stars' };
  if (month === 1 && today <= 3) return { id: `greeting-newyear-${year}`, title: 'Happy New Year', accent: 'Umwaka mushya muhire', text: `May ${year} be good to you and your home.`, button: 'See all products', link: '/shop', picture: year === 2027 ? 'year' : 'home', tone: 'night', effect: 'fireworks' };
  return null;
}

const both = names => names.length > 2 ? `${names.slice(0, 2).join(', ')} and ${names.length - 2} more` : names.join(' and ');
export function ownNews({ now = Date.now(), visits = 1, before = 0, market = [], saved = [], facts = {}, count = 0, subtotal = 0, waiting = false, user, store, mayAsk = false, phone = false, installable = false, off = [] }) {
  const list = [], add = (group, item) => { if (!off.includes(group)) list.push(item); };
  const seller = user?.role === 'seller', buyer = !user || user.role === 'buyer';
  const greeting = greetingFor(now);
  if (greeting) add('greeting', { ...greeting, form: 'window', weight: 100, after: 2.5 });

  if (buyer) {
    for (const product of market.filter(item => saved.includes(String(item.id)) && facts[item.id])) {
      const then = facts[product.id], base = { picture: 'heart', tone: 'forest', button: 'See it', link: `/products/${product.id}`, photo: product.image || '', product, often: 'once', after: 4 };
      if (product.stock > 0 && product.price < then.price * 0.98) add('saved', { ...base, id: `saved-price-${product.id}-${product.price}`, weight: 80, title: 'The price went down', text: `${product.name} now costs ${money(product.price)}. It was ${money(then.price)} when you saved it.` });
      else if (product.stock > 0 && !(then.stock > 0)) add('saved', { ...base, id: `saved-back-${product.id}-${dayInKigali(now)}`, weight: 78, title: 'Back in stock', text: `${product.name}, which you saved, can be ordered again.` });
      else if (product.stock > 0 && product.stock <= 2 && then.stock > product.stock) add('saved', { ...base, id: `saved-last-${product.id}-${product.stock}`, weight: 76, title: product.stock === 1 ? 'Only one left' : `Only ${product.stock} left`, text: `${product.name}, which you saved, is almost sold out.` });
    }
    if (count > 0 && !waiting) add('basket', { id: 'basket-waits', often: 'day', moment: 'leaving', page: 'products', weight: 70, title: 'Your basket is ready to send', text: `${count === 1 ? '1 product' : `${count} products`}, ${money(subtotal)}. The order is already written: you only press send in WhatsApp.`, button: 'See my basket', link: '/cart', picture: 'basket', tone: 'amber' });
    const fresh = visits > 1 && before && now - before > 12 * 36e5 ? market.filter(item => item.stock > 0 && new Date(item.createdAt) > before) : [];
    if (fresh.length) add('fresh', { id: `fresh-${dayInKigali(now)}`, often: 'once', weight: 40, after: 8, page: 'home', title: fresh.length === 1 ? 'One new product since your last visit' : `${fresh.length} new products since your last visit`, text: `${both(fresh.map(item => item.name))}.`, button: 'See what is new', link: '/shop', picture: 'shop', tone: 'amber' });
    if (phone && installable && visits > 1) add('install', { id: 'install', often: 'once', weight: 30, after: 20, action: 'install', title: 'Put BereProperty on your phone', text: 'It opens from your home screen like an app, and takes almost no space.', button: 'Add it', picture: 'phone', tone: 'forest' });
  }
  if (seller && store && !store.verified && mayAsk) add('verify', { id: 'verify', often: 'day', weight: 50, after: 5, title: 'Get the verified badge', text: 'Buyers see a green tick beside the name of a shop we checked.', button: 'Ask for it', link: '/seller/verification', picture: 'tag', tone: 'forest' });
  return list;
}
