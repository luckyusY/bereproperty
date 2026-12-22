import { BoxGeometry, CanvasTexture, CapsuleGeometry, CatmullRomCurve3, CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, RepeatWrapping, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Everything is in metres, stands on y = 0 and faces +z.
const mix = (hex, amount) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 + amount)))).toString(16).padStart(2, '0')).join('');

function grain(colour, sideways) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d');
  c.fillStyle = colour; c.fillRect(0, 0, 256, 256);
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 95; i++) {
    c.strokeStyle = mix(colour, random() > 0.5 ? 0.09 : -0.17); c.globalAlpha = 0.16 + random() * 0.4; c.lineWidth = 0.6 + random() * 2.2;
    const x = random() * 256, bend = (random() - 0.5) * 12;
    c.beginPath(); c.moveTo(x, -4); c.bezierCurveTo(x + bend, 80, x - bend, 170, x + bend / 2, 260); c.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace; texture.wrapS = texture.wrapT = RepeatWrapping;
  if (sideways) { texture.center.set(0.5, 0.5); texture.rotation = Math.PI / 2; }
  return texture;
}
const wood = (colour, sideways) => new MeshStandardMaterial({ map: grain(colour, sideways), color: '#d9c3b4', roughness: 0.42, envMapIntensity: 0.55 });
const plain = (colour, roughness = 0.5, metalness = 0) => new MeshStandardMaterial({ color: colour, roughness, metalness });

function box(parent, material, [w, h, d], [x, y, z], round = 0) {
  const mesh = new Mesh(round ? new RoundedBoxGeometry(w, h, d, 4, Math.min(round, w / 2.01, h / 2.01, d / 2.01)) : new BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh); return mesh;
}
function rod(parent, material, radius, length, [x, y, z], axis = 'y') {
  const mesh = new Mesh(new CylinderGeometry(radius, radius, length, 14), material);
  if (axis === 'x') mesh.rotation.z = Math.PI / 2;
  if (axis === 'z') mesh.rotation.x = Math.PI / 2;
  mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh);
}
function handle(parent, material, length, [x, y, z], axis = 'y') {
  rod(parent, material, 0.006, length, [x, y, z + 0.032], axis);
  for (const end of [-0.4, 0.4]) rod(parent, material, 0.005, 0.032, axis === 'y' ? [x, y + length * end, z + 0.016] : [x + length * end, y, z + 0.016], 'z');
}
// A drawer that can slide towards the buyer.
function drawer(parent, front, inside, metal, [w, h, depth], [x, y, z], pull = 0.6) {
  const group = new Group();
  group.position.set(x, y, z);
  box(group, front, [w, h, 0.018], [0, 0, 0.009], 0.003);
  const side = h * 0.7;
  box(group, inside, [w - 0.03, 0.01, depth], [0, -h / 2 + 0.02, -depth / 2]);
  for (const s of [-1, 1]) box(group, inside, [0.012, side, depth], [s * (w / 2 - 0.021), -h / 2 + 0.02 + side / 2, -depth / 2]);
  box(group, inside, [w - 0.03, side, 0.012], [0, -h / 2 + 0.02 + side / 2, -depth + 0.006]);
  handle(group, metal, Math.min(0.13, w * 0.4), [0, 0, 0.018], 'x');
  group.userData.slide = { from: z, by: depth * pull };
  parent.add(group);
}
const tones = { white: '#e9e8e4', black: '#2b2c2e', brown: '#b9702f', grey: '#9b9ea0', gray: '#9b9ea0', cream: '#e6dcc6', beige: '#d6c5a6' };
const paint = (colour, fallback) => { const tone = tones[colour] || fallback; return ['white', 'black', 'grey', 'gray', 'cream'].includes(colour) ? { face: plain(tone, 0.45), top: plain(tone, 0.45), tone } : { face: wood(tone), top: wood(tone, true), tone }; };

function wardrobe({ w = 1.5, d = 0.6, h = 2 }, colour) {
  const g = new Group(), { face, tone } = paint(colour, '#b06a2c'), dark = plain('#2a211a', 0.9), metal = colour === 'white' ? plain('#1d1e20', 0.4, 0.3) : plain('#d9dadb', 0.25, 0.9), inside = plain(mix(tone, 0.12), 0.7);
  const foot = 0.07, top = 0.05, z = d / 2 - 0.02, body = h - foot - top;
  box(g, face, [w - 0.02, body, d - 0.03], [0, foot + body / 2, -0.012]);
  box(g, dark, [w - 0.05, body - 0.02, 0.004], [0, foot + body / 2, z - 0.006]);
  box(g, face, [w - 0.05, foot, d - 0.07], [0, foot / 2, -0.02]);
  box(g, face, [w + 0.03, top, d + 0.02], [0, h - top / 2, 0], 0.012);
  const gap = 0.005, low = foot + 0.012, high = h - top - 0.008, drawerH = 0.17, stack = drawerH * 2 + gap * 2;
  const door = (x, width, from, material = face) => { box(g, material, [width - gap, high - from, 0.02], [x, (high + from) / 2, z + 0.006], 0.004); return (high + from) / 2; };
  const inset = (x, width, from) => box(g, face, [width - 0.13, high - from - 0.2, 0.007], [x, (high + from) / 2, z + 0.018], 0.003);
  if (w >= 1.45) {
    const mid = w * 0.29, side = (w - mid - 0.02) / 2, x = mid / 2 + side / 2, reach = low + stack;
    for (const s of [-1, 1]) { const y = door(s * x, side, low); inset(s * x, side, low); handle(g, metal, 0.22, [s * (mid / 2 + 0.05), y + 0.02, z + 0.017]); }
    const y = door(0, mid, reach);
    box(g, plain('#cfd9dc', 0.04, 1), [mid - 0.12, high - reach - 0.14, 0.006], [0, y, z + 0.018], 0.003);
    handle(g, metal, 0.22, [mid / 2 - 0.035, low + (high - low) / 2 + 0.02, z + 0.017]);
    for (const i of [0, 1]) drawer(g, face, inside, metal, [mid - gap, drawerH, d * 0.75], [0, low + drawerH / 2 + i * (drawerH + gap), z], i ? 0.32 : 0.68);
  } else {
    const half = (w - 0.02) / 2;
    door(half / 2, half, low); door(-half / 2, half, low + stack);
    for (const s of [-1, 1]) handle(g, metal, 0.2, [s * 0.05, h * 0.6, z + 0.017]);
    for (const i of [0, 1]) drawer(g, face, inside, metal, [half - gap, drawerH, d * 0.75], [-half / 2, low + drawerH / 2 + i * (drawerH + gap), z], i ? 0.32 : 0.68);
  }
  return g;
}

function desk({ w = 1.2, d = 0.6, h = 0.78 }, colour) {
  const g = new Group(), { face, top, tone } = paint(colour, '#9a6546'), metal = plain('#c9a45c', 0.3, 0.9), inside = plain(mix(tone, 0.25), 0.7);
  const slab = 0.036, leg = 0.024, under = h - slab, pw = Math.min(0.42, w * 0.36), px = w / 2 - 0.04 - leg - pw / 2, ph = under * 0.72, z = d / 2 - 0.035;
  box(g, top, [w, slab, d], [0, h - slab / 2, 0], 0.004);
  for (const s of [-1, 1]) box(g, face, [leg, under, d - 0.05], [s * (w / 2 - 0.04 - leg / 2), under / 2, 0]);
  box(g, top, [w - 0.1, under * 0.5, 0.018], [0, under * 0.75, -d / 2 + 0.06]);
  box(g, face, [pw, ph, d - 0.09], [px, under - ph / 2, -0.01]);
  for (let i = 0; i < 3; i++) drawer(g, top, inside, metal, [pw - 0.008, ph / 3 - 0.006, d * 0.7], [px, under - ph / 6 - i * ph / 3, z], 0.26 + i * 0.22);
  return g;
}

function cabinet({ w = 1.2, d = 0.4, h = 0.8 }, colour) {
  const g = new Group(), { face, top, tone } = paint(colour, '#c2762a'), gold = plain('#d9b25a', 0.25, 0.9), inside = plain(mix(tone, 0.12), 0.7), dark = plain('#2a1a0d', 0.9);
  const foot = 0.06, slab = 0.026, body = h - foot - slab, z = d / 2 - 0.02, low = foot + 0.012, high = foot + body - 0.01, side = w * 0.36, mid = w - side * 2 - 0.02, dh = body * 0.22;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, face, [0.05, foot, 0.05], [sx * (w / 2 - 0.05), foot / 2, sz * (d / 2 - 0.06)]);
  box(g, face, [w - 0.03, body, d - 0.03], [0, foot + body / 2, -0.012]);
  box(g, dark, [w - 0.05, body - 0.02, 0.004], [0, foot + body / 2, z - 0.006]);
  box(g, top, [w + 0.01, slab, d + 0.02], [0, h - slab / 2, 0], 0.006);
  for (const s of [-1, 1]) {
    const x = s * (mid / 2 + side / 2);
    box(g, face, [side - 0.006, high - low, 0.02], [x, (high + low) / 2, z + 0.006], 0.004);
    box(g, face, [side - 0.11, high - low - 0.13, 0.007], [x, (high + low) / 2, z + 0.018], 0.003);
    handle(g, gold, 0.11, [s * (mid / 2 + 0.032), h * 0.66, z + 0.017]);
  }
  const doorTop = high - dh - 0.006;
  box(g, face, [mid - 0.006, doorTop - low, 0.02], [0, (doorTop + low) / 2, z + 0.006], 0.004);
  box(g, plain('#20262a', 0.08, 0.4), [mid - 0.1, doorTop - low - 0.1, 0.006], [0, (doorTop + low) / 2, z + 0.018]);
  handle(g, gold, 0.11, [mid / 2 - 0.03, h * 0.6, z + 0.017]);
  drawer(g, face, inside, gold, [mid - 0.006, dh, d * 0.7], [0, high - dh / 2, z]);
  return g;
}

function tv({ w = 1.7, d = 0.4, h = 1.45 }, colour) {
  const g = new Group(), { face, top } = paint(colour, '#b26d35'), white = plain('#eceae5', 0.5), metal = plain('#6b6d70', 0.35, 0.8), inside = plain('#d8c3a5', 0.7), dark = plain('#3a2415', 0.9);
  const t = 0.022, tower = w * 0.27, left = -w / 2, base = Math.min(0.32, h * 0.23), bench = base * 1.42, z = d / 2;
  box(g, face, [tower, h, t], [left + tower / 2, h / 2, -z + t / 2]);
  for (const y of [0.52, 0.7, 0.87]) box(g, top, [tower + 0.03, t, d * 0.6], [left + tower / 2, h * y, -z + d * 0.3]);
  box(g, face, [t, h * 0.32, d * 0.72], [left + tower - t / 2, base + h * 0.16, -z + d * 0.36]);
  box(g, dark, [w * 0.42 - 0.03, base - 0.03, d - 0.04], [left + w * 0.21, base / 2, -0.01]);
  box(g, top, [w * 0.62, t, d], [left + w * 0.31, base - t / 2, 0]);
  box(g, top, [w, t, d], [0, t / 2 + 0.02, 0]);
  for (const x of [left + t / 2, left + w * 0.42, w / 2 - t / 2]) box(g, face, [t, base, d], [x, base / 2 + 0.01, 0]);
  box(g, top, [w * 0.62, t, d * 0.94], [w / 2 - w * 0.31, bench, 0]);
  for (const x of [w / 2 - t / 2, w / 2 - w * 0.62 + t / 2, w / 2 - w * 0.24]) box(g, face, [t, bench - 0.02, d * 0.94], [x, bench / 2, 0]);
  drawer(g, white, inside, metal, [w * 0.42 - 0.05, base - 0.075, d * 0.7], [left + w * 0.21, base / 2 + 0.008, z - 0.02]);
  drawer(g, white, inside, metal, [w * 0.24 - 0.05, bench - base - 0.01, d * 0.66], [w / 2 - w * 0.12, (bench + base) / 2 - 0.004, z - 0.035]);
  return g;
}

function bed({ w = 1.6, d = 2, h = 1.12 }, colour) {
  const g = new Group(), tone = tones[colour] || '#8b8391', cloth = plain(tone, 0.95), seam = plain(mix(tone, -0.35), 1), sheet = plain('#f1f1ef', 0.9);
  const outer = w + 0.12, length = d + 0.16, rail = 0.36, foot = 0.05, z = length / 2;
  const channels = (height, atZ, thick, n) => { const step = outer / n; box(g, seam, [outer - 0.02, height - 0.02, thick * 0.6], [0, foot + height / 2, atZ]); for (let i = 0; i < n; i++) box(g, cloth, [step - 0.004, height, thick], [-outer / 2 + step * (i + 0.5), foot + height / 2, atZ], 0.028); };
  channels(h - foot, -z + 0.05, 0.1, 9);
  channels(rail, z - 0.045, 0.09, 9);
  for (const s of [-1, 1]) box(g, cloth, [0.08, rail - 0.04, length - 0.16], [s * (outer / 2 - 0.04), foot + rail / 2 - 0.02, 0], 0.025);
  box(g, seam, [outer - 0.1, 0.1, length - 0.14], [0, foot + 0.16, 0]);
  box(g, sheet, [w - 0.02, 0.24, d - 0.01], [0, foot + 0.33, 0.01], 0.06);
  for (const s of [-1, 1]) for (const e of [-1, 1]) box(g, plain('#1f1c1a', 0.8), [0.06, foot, 0.06], [s * (outer / 2 - 0.08), foot / 2, e * (z - 0.1)]);
  return g;
}

function pipe(inch) {
  const [a, b] = String(inch || '1/2').split('/').map(Number), thick = (a / (b || 1)) * 0.0127;
  const g = new Group(), copper = plain('#cb7444', 0.22, 1), r = Math.max(0.0045, thick), rows = Math.max(3, Math.round(0.03 / r) + 1), across = Math.max(5, Math.min(11, Math.round(0.055 / r) + 2));
  for (let i = 0; i < across; i++) for (let j = 0; j < rows; j++) {
    const ring = new Mesh(new TorusGeometry(0.19 + i * r * 2.02 + (j % 2) * r * 0.5, r, 10, 84), copper);
    ring.rotation.x = Math.PI / 2 + Math.sin(i * 3.1 + j * 1.7) * 0.008; ring.rotation.y = Math.cos(i * 2.3 + j) * 0.008;
    ring.position.y = r + j * r * 1.8; ring.castShadow = ring.receiveShadow = true; g.add(ring);
  }
  const R = 0.19 + across * r * 2.02, y = r * 1.1, end = [];
  for (let i = 0; i <= 8; i++) { const t = 2.3 - i * 0.1; end.push(new Vector3(Math.cos(t) * (R + i * i * 0.0011), y, Math.sin(t) * (R + i * i * 0.0011))); }
  const tail = new Mesh(new TubeGeometry(new CatmullRomCurve3(end), 40, r, 14), copper), hollow = new Mesh(new TubeGeometry(new CatmullRomCurve3(end), 40, r * 0.84, 14), new MeshStandardMaterial({ color: '#5a2c18', roughness: 0.5, metalness: 0.6, side: DoubleSide }));
  tail.castShadow = true; g.add(tail, hollow);
  return g;
}

function sizeBox({ w, d, h }) {
  const g = new Group();
  box(g, plain('#e4d6bb', 0.8), [w, h, d], [0, h / 2, 0], Math.min(w, d, h) * 0.03);
  return g;
}

const defaults = { wardrobe: { w: 1.5, d: 0.6, h: 2 }, desk: { w: 1.2, d: 0.6, h: 0.78 }, cabinet: { w: 1.2, d: 0.4, h: 0.8 }, tv: { w: 1.7, d: 0.4, h: 1.45 }, bed: { w: 1.6, d: 2, h: 1.12 } };
const makers = { wardrobe, desk, cabinet, tv, bed, box: sizeBox };

export function makeModel({ shape, size, colour, inch }) {
  if (shape === 'pipe') return { model: pipe(inch), dims: { w: 0.62, d: 0.62, h: 0.09 } };
  const dims = { ...defaults[shape], ...Object.fromEntries(Object.entries(size).filter(([, value]) => value)) };
  return { model: makers[shape](dims, colour), dims: shape === 'bed' ? { w: dims.w + 0.12, d: dims.d + 0.16, h: dims.h } : dims };
}

// A plain figure, 1.70 m tall, to judge size against.
export function makePerson() {
  const g = new Group(), skin = plain('#a9b5a8', 0.9);
  const part = (radius, length, x, y, tilt = 0) => { const mesh = new Mesh(new CapsuleGeometry(radius, length, 6, 16), skin); mesh.position.set(x, y, 0); mesh.rotation.z = tilt; mesh.castShadow = true; g.add(mesh); return mesh; };
  const head = new Mesh(new SphereGeometry(0.105, 24, 18), skin); head.scale.set(0.9, 1.14, 1); head.position.y = 1.58; head.castShadow = true; g.add(head);
  part(0.045, 0.06, 0, 1.44); const chest = part(0.145, 0.3, 0, 1.18); chest.scale.set(1.18, 1, 0.72); const hips = part(0.135, 0.08, 0, 0.92); hips.scale.set(1.1, 1, 0.75);
  for (const s of [-1, 1]) { part(0.068, 0.72, s * 0.082, 0.43); part(0.045, 0.52, s * 0.225, 1.08, s * 0.09); }
  return g;
}
