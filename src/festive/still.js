import { useEffect, useState } from 'react';

// One switch for everything that moves only for decoration: the holiday lights, the stars and the fireworks. The choice is kept on this device.
const KEY = 'bereproperty-still';
const read = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
const apply = still => { if (still) document.body.dataset.still = ''; else delete document.body.dataset.still; };
export function setStill(still) {
  try { if (still) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch {}
  apply(still);
  window.dispatchEvent(new CustomEvent('bere-still', { detail: still }));
}
export function useStill() {
  const [still, change] = useState(read);
  useEffect(() => { apply(read()); const heard = event => change(event.detail); addEventListener('bere-still', heard); return () => removeEventListener('bere-still', heard); }, []);
  return [still, setStill];
}
