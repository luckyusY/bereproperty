import { useEffect, useState } from 'react';

// The browser offers once that this website can be installed. The offer is kept here, for the button in the header and for the pop-up.
let offer = null, installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
const listeners = new Set(), tell = () => listeners.forEach(listener => listener());
addEventListener('beforeinstallprompt', event => { event.preventDefault(); offer = event; tell(); });
addEventListener('appinstalled', () => { installed = true; offer = null; tell(); });

export const canInstall = () => !installed && Boolean(offer || ios);
export async function install() {
  if (!offer) { alert('To install: tap the Share button, then “Add to Home Screen”.'); return; }
  await offer.prompt(); offer = null; tell();
}
export function useInstall() {
  const [ready, setReady] = useState(canInstall);
  useEffect(() => { const look = () => setReady(canInstall()); look(); listeners.add(look); return () => listeners.delete(look); }, []);
  return ready;
}
