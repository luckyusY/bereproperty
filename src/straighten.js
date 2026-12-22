// Turns the front of a product, photographed from any angle, into a flat picture seen straight on.
// `points` are the four corners as shares of the photo (0 to 1): top left, top right, bottom right, bottom left.
function solve(points, width, height) {
  const target = [[0, 0], [width, 0], [width, height], [0, height]], rows = [];
  target.forEach(([x, y], i) => {
    const [u, v] = [points[i * 2], points[i * 2 + 1]];
    rows.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  });
  for (let i = 0; i < 8; i++) {
    let best = i;
    for (let j = i + 1; j < 8; j++) if (Math.abs(rows[j][i]) > Math.abs(rows[best][i])) best = j;
    [rows[i], rows[best]] = [rows[best], rows[i]];
    for (let j = 0; j < 8; j++) {
      if (j === i) continue;
      const share = rows[j][i] / rows[i][i];
      for (let k = i; k < 9; k++) rows[j][k] -= share * rows[i][k];
    }
  }
  return rows.map((row, i) => row[8] / row[i]);
}

export function straighten(image, points, width, height) {
  const w = image.naturalWidth || image.width, h = image.naturalHeight || image.height;
  const source = document.createElement('canvas');
  source.width = w; source.height = h;
  const from = source.getContext('2d', { willReadFrequently: true });
  from.drawImage(image, 0, 0);
  const pixels = from.getImageData(0, 0, w, h).data;
  const flat = document.createElement('canvas');
  flat.width = Math.round(width); flat.height = Math.round(height);
  const to = flat.getContext('2d'), out = to.createImageData(flat.width, flat.height), data = out.data;
  const [a, b, c, d, e, f, g, i] = solve(points.map((value, n) => value * (n % 2 ? h : w)), flat.width, flat.height);
  for (let y = 0, at = 0; y < flat.height; y++) for (let x = 0; x < flat.width; x++, at += 4) {
    const depth = g * x + i * y + 1;
    const u = Math.max(0, Math.min(w - 1.001, (a * x + b * y + c) / depth)), v = Math.max(0, Math.min(h - 1.001, (d * x + e * y + f) / depth));
    const left = u | 0, top = v | 0, dx = u - left, dy = v - top, p = (top * w + left) * 4, q = p + w * 4;
    for (let k = 0; k < 3; k++) data[at + k] = (pixels[p + k] * (1 - dx) + pixels[p + 4 + k] * dx) * (1 - dy) + (pixels[q + k] * (1 - dx) + pixels[q + 4 + k] * dx) * dy;
    data[at + 3] = 255;
  }
  to.putImageData(out, 0, 0);
  return flat;
}

// The usual colour down the two edges of a flat front, for the sides the photo does not show.
export function edgeColour(flat) {
  const strip = Math.max(2, Math.round(flat.width * 0.035)), read = flat.getContext('2d'), all = [[], [], []];
  for (const x of [0, flat.width - strip]) { const { data } = read.getImageData(x, 0, strip, flat.height); for (let i = 0; i < data.length; i += 28) for (let k = 0; k < 3; k++) all[k].push(data[i + k]); }
  return '#' + all.map(values => values.sort((a, b) => a - b)[values.length >> 1].toString(16).padStart(2, '0')).join('');
}

// Four corners that go around the front without crossing.
export function isFront(points) {
  if (points?.length !== 8 || points.some(value => !(value >= 0 && value <= 1))) return false;
  const at = i => [points[(i % 4) * 2], points[(i % 4) * 2 + 1]];
  return [0, 1, 2, 3].every(i => { const [a, b, c] = [at(i), at(i + 1), at(i + 2)]; return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) > 0.002; });
}

export const loadPhoto = url => new Promise((resolve, reject) => {
  const image = new Image();
  if (!url.startsWith('blob:')) image.crossOrigin = 'anonymous';
  image.onload = () => resolve(image);
  image.onerror = () => reject(new Error('Photo did not load'));
  image.src = url;
});
