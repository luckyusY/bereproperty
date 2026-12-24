import { api } from './api.js';

// What the buying guide remembers on this device: which tips were seen, and orders opened in WhatsApp that still need an answer.
const TIPS = 'bereproperty-guide';
const ORDERS = 'bereproperty-whatsapp-orders';
const HOUR = 36e5;
const read = (key, empty) => { try { return JSON.parse(localStorage.getItem(key)) || empty; } catch { return empty; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };

export const tipSeen = tip => { const seen = read(TIPS, {}); return Boolean(seen.off || seen[tip]); };
export const markTip = tip => write(TIPS, { ...read(TIPS, {}), [tip]: true });
export const resetTips = () => write(TIPS, { welcome: true });

const orders = () => read(ORDERS, []).filter(order => Date.now() - order.openedAt < 7 * 24 * HOUR);
const change = (id, values) => write(ORDERS, orders().map(order => order.id === id ? { ...order, ...values } : order));

// Called when a buyer opens WhatsApp with an order written for them.
export function noteOrder({ shop, items, url }) {
  const id = shop.slug || shop.name || 'shop';
  write(ORDERS, [...orders().filter(order => order.id !== id), { id, name: shop.name || 'the shop', phone: shop.phone || '', items: items.map(({ product, quantity }) => ({ id: String(product.id), name: product.name, quantity })), url, openedAt: Date.now(), asked: 0 }].slice(-6));
  window.dispatchEvent(new CustomEvent('bere-order', { detail: id }));
  countAsks(items.map(({ product }) => product.id));
}
// The server counts visitors who asked about a product, so a card only says "Popular" when it is true.
export const countAsks = ids => api('/products/asked', { method: 'POST', body: JSON.stringify({ ids }), keepalive: true }).catch(() => {});
export const findOrder = id => orders().find(order => order.id === id);
// Opened in WhatsApp, but we do not know yet if it was sent. Asked twice at most.
export const unansweredOrder = () => orders().find(order => !order.sentAt && order.asked < 2);
// Sent a few hours ago: worth asking once whether the shop replied.
export const quietOrder = () => orders().find(order => order.sentAt && !order.followed && Date.now() - order.sentAt > 3 * HOUR);
export const markAsked = order => change(order.id, { asked: order.asked + 1 });
export const markSent = order => change(order.id, { sentAt: Date.now() });
export const markFollowed = order => change(order.id, { followed: true });
