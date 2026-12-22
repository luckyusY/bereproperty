export async function api(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const base = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
  // Reading a page gives up after 25 seconds so it can offer "Try again". Saving and uploading are left to finish.
  const signal = options.method && options.method !== 'GET' ? undefined : AbortSignal.timeout?.(25000);
  let response;
  try { response = await fetch(`${base}${path}`, { signal, ...options, headers, credentials: 'include' }); }
  catch { throw new Error('No connection. Check your internet and try again.'); }
  const data = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data?.error || `Request failed (${response.status})`), { status: response.status });
  return data;
}

export const toCartItems = items => (items || []).filter(item => item.product).map(item => ({ product: item.product, quantity: item.quantity }));
