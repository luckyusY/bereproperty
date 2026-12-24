import { useEffect, useState } from 'react';
import { imageUrl } from './data.js';

// The colour of a product, read from its own photo: { h, s } for a light background that suits it. Greys and white photos keep the colour of the category.
const known = new Map();
async function read(url) {
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.src = imageUrl(url, 40);
  await image.decode();
  const size = 24, canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0, size, size);
  const { data } = context.getImageData(0, 0, size, size), bins = Array.from({ length: 24 }, () => [0, 0]);
  let all = 0;
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255], max = Math.max(r, g, b), min = Math.min(r, g, b), spread = max - min, light = (max + min) / 2;
    // The product stands in the middle, so the edges count less.
    const x = (i / 4 % size) / (size - 1) - 0.5, y = Math.floor(i / 4 / size) / (size - 1) - 0.5, weight = 1.2 - Math.hypot(x, y) * 1.5;
    all += Math.max(0.1, weight);
    if (spread < 0.12 || light < 0.08 || light > 0.95) continue;
    const h = 60 * (max === r ? ((g - b) / spread + 6) % 6 : max === g ? (b - r) / spread + 2 : (r - g) / spread + 4), bin = bins[Math.floor(h / 15) % 24], value = Math.max(0.1, weight) * spread;
    bin[0] += value; bin[1] += value * h;
  }
  const best = bins.reduce((a, b) => b[0] > a[0] ? b : a), strength = best[0] / all;
  return strength < 0.035 ? null : { h: Math.round(best[1] / best[0]), s: Math.round(Math.min(62, 26 + strength * 170)) };
}
export function useTint(url) {
  const [, tell] = useState(0);
  useEffect(() => {
    if (!url || known.has(url)) return undefined;
    let active = true;
    read(url).catch(() => null).then(tint => { known.set(url, tint); if (active) tell(count => count + 1); });
    return () => { active = false; };
  }, [url]);
  return known.get(url) || null;
}
