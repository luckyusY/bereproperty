import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, toCartItems } from './api';

const AuthContext = createContext(null);
const CartContext = createContext(null);
const GUEST_CART_KEY = 'bereproperty-guest-cart-v2';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [store, setStore] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { api('/auth/me').then(({ user: current, store: currentStore }) => { setUser(current); setStore(currentStore); }).catch(() => {}).finally(() => setLoading(false)); }, []);
  const login = useCallback(async (email, password) => { const result = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }); setUser(result.user); setStore(result.store || null); return result; }, []);
  const register = useCallback(async payload => { const result = await api('/auth/register', { method: 'POST', body: JSON.stringify(payload) }); setUser(result.user); setStore(result.store || null); return result; }, []);
  const resetPassword = useCallback(async (token, password) => { const result = await api('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, password }) }); setUser(result.user); setStore(result.store || null); return result; }, []);
  const logout = useCallback(async () => { await api('/auth/logout', { method: 'POST' }).catch(() => {}); setUser(null); setStore(null); }, []);
  const value = useMemo(() => ({ user, store, setStore, loading, login, register, resetPassword, logout }), [user, store, loading, login, register, resetPassword, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

function readGuest() {
  try {
    let value = localStorage.getItem(GUEST_CART_KEY);
    return JSON.parse(value || '[]');
  } catch { return []; }
}

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState(readGuest);
  const [accountCartReady, setAccountCartReady] = useState(false);
  const [settledFor, setSettledFor] = useState(null);
  const syncedUser = useRef(null);
  const latestItems = useRef(items);
  const [lastAdded, setLastAdded] = useState(null);

  useEffect(() => { latestItems.current = items; }, [items]);

  useEffect(() => {
    let active = true;
    setAccountCartReady(false);
    if (user?.role === 'buyer') {
      const guest = readGuest();
      const carry = syncedUser.current && syncedUser.current !== user.id ? latestItems.current : [];
      const mergeItems = [...guest, ...carry];
      if (guest.length) localStorage.removeItem(GUEST_CART_KEY);
      api('/cart/merge', { method: 'POST', body: JSON.stringify({ items: mergeItems.map(({ product, quantity }) => ({ productId: product.id, quantity })) }) })
        .then(data => { if (active) { syncedUser.current = user.id; setItems(toCartItems(data.items)); setAccountCartReady(true); setSettledFor(user.id); } })
        .catch(() => { if (active) { if (mergeItems.length) localStorage.setItem(GUEST_CART_KEY, JSON.stringify(mergeItems)); setAccountCartReady(true); setSettledFor(user.id); } });
    } else {
      if (user?.role === 'seller' || user?.role === 'admin') { setItems([]); syncedUser.current = null; }
      if (!user) syncedUser.current = null;
      setAccountCartReady(true);
    }
    return () => { active = false; };
  }, [user]);

  useEffect(() => {
    if (user?.role === 'buyer') {
      if (syncedUser.current !== user.id) return;
      if (accountCartReady) api('/cart', { method: 'PUT', body: JSON.stringify({ items: items.map(({ product, quantity }) => ({ productId: product.id, quantity })) }) }).catch(() => {});
    } else if (!user) localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  }, [items, user, accountCartReady]);

  const add = useCallback((product, quantity = 1) => {
    const available = Math.max(0, Number(product.stock) || 0);
    if (!available) return;
    const already = latestItems.current.find(item => String(item.product.id) === String(product.id))?.quantity || 0;
    setLastAdded({ product, at: Date.now(), full: already >= available });
    setItems(current => {
    const found = current.find(item => String(item.product.id) === String(product.id));
    return found ? current.map(item => String(item.product.id) === String(product.id) ? { ...item, quantity: Math.min(available, item.quantity + quantity) } : item) : [...current, { product, quantity: Math.min(available, quantity) }];
    });
  }, []);
  const setQuantity = useCallback((productId, quantity) => setItems(current => quantity < 1 ? current.filter(item => String(item.product.id) !== String(productId)) : current.map(item => String(item.product.id) === String(productId) ? { ...item, quantity: Math.min(item.product.stock || 999, quantity) } : item)), []);
  const remove = useCallback(productId => setItems(current => current.filter(item => String(item.product.id) !== String(productId))), []);
  // Brings prices, stock and shop contacts up to date and returns a sentence for each change the buyer should know about.
  const refresh = useCallback(async () => {
    const latest = new Map(await Promise.all(latestItems.current.map(async ({ product }) => [String(product.id), await api(`/products/${product.id}`).catch(error => error.status === 404 ? null : product)])));
    const changes = [];
    for (const { product, quantity } of latestItems.current) {
      const now = latest.get(String(product.id));
      if (!now || now.stock < 1) changes.push(`${product.name} is no longer available, so it was removed.`);
      else {
        if (now.price !== product.price) changes.push(`The price of ${product.name} is now RWF ${now.price.toLocaleString('en-US')}.`);
        if (now.stock < quantity) changes.push(`Only ${now.stock} of ${product.name} left, so the quantity was lowered.`);
      }
    }
    setItems(current => current.flatMap(item => {
      const now = latest.has(String(item.product.id)) ? latest.get(String(item.product.id)) : item.product;
      return now && now.stock > 0 ? [{ product: now, quantity: Math.min(now.stock, item.quantity) }] : [];
    }));
    return changes;
  }, []);
  const clear = useCallback(() => { setItems([]); localStorage.removeItem(GUEST_CART_KEY); }, []);
  const value = useMemo(() => ({ items, lastAdded, ready: user?.role !== 'buyer' || settledFor === user.id, add, setQuantity, remove, refresh, clear, count: items.reduce((sum, item) => sum + item.quantity, 0), subtotal: items.reduce((sum, item) => sum + item.product.price * item.quantity, 0) }), [items, lastAdded, user, settledFor, add, setQuantity, remove, refresh, clear]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
