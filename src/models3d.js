import { BoxGeometry, CanvasTexture, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, SRGBColorSpace } from 'three';
import { figure, FIGURE } from './figure.js';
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
const wood = (colour, sideways) => new MeshStandardMaterial({ map: grain(colour, sideways), roughness: 0.45, envMapIntensity: 0.5 });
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
  if (metal) handle(group, metal, Math.min(0.13, w * 0.4), [0, 0, 0.018], 'x');
  group.userData.slide = { from: z, by: depth * pull };
  parent.add(group);
}
// The sides the photo does not show: the colour of the front, a little darker or lighter as light would make it. Wood gets a grain, paint stays flat.
const sides = colour => {
  const [r, g, b] = [1, 3, 5].map(at => parseInt(colour.slice(at, at + 2), 16)), wooden = Math.max(r, g, b) - Math.min(r, g, b) > 45;
  const tone = (amount, across) => { const shade = mix(colour, amount); return new MeshBasicMaterial({ toneMapped: false, ...(wooden ? { map: grain(shade, across) } : { color: shade }) }); };
  const flank = tone(-0.2);
  return [flank, flank, tone(0.1, true), tone(-0.5), flank, tone(-0.3)];
};
const picture = canvas => { const texture = new CanvasTexture(canvas); texture.colorSpace = SRGBColorSpace; texture.anisotropy = 8; return new MeshBasicMaterial({ map: texture, toneMapped: false }); };

// The shop's own photo, straightened, on a box of the stated size.
function photoBox({ w, d, h }, { front, side, top, edge, feet = 0 }) {
  const g = new Group(), body = sides(edge), y = feet + (h - feet) / 2, tall = h - feet;
  box(g, body, [w, tall, d], [0, y, 0]);
  const face = (canvas, wide, high, at, turn) => { const mesh = new Mesh(new PlaneGeometry(wide, high), picture(canvas)); mesh.position.set(...at); mesh.rotation.set(...turn); g.add(mesh); };
  face(front, w, tall, [0, y, d / 2 + 0.001], [0, 0, 0]);
  if (side) face(side, d, tall, [-w / 2 - 0.001, y, 0], [0, -Math.PI / 2, 0]);
  if (top) face(top, w, d, [0, h + 0.001, 0], [-Math.PI / 2, 0, 0]);
  if (feet) for (const sx of [-1, 1]) for (const sz of [-1, 1]) rod(g, body[0], 0.028, feet, [sx * (w / 2 - 0.07), feet / 2, sz * (d / 2 - 0.06)]);
  return g;
}

// Covered in the wood of its own top, straightened from the photo.
function desk({ w = 1.2, d = 0.6, h = 0.8 }, { top: photo }) {
  const slice = document.createElement('canvas');
  slice.width = slice.height = 256;
  slice.getContext('2d').drawImage(photo, photo.width * 0.02, photo.height * 0.45, photo.width * 0.34, photo.height * 0.5, 0, 0, 256, 256);
  const veneer = (canvas, upright) => { const texture = new CanvasTexture(canvas); texture.colorSpace = SRGBColorSpace; texture.anisotropy = 8; if (upright) { texture.center.set(0.5, 0.5); texture.rotation = Math.PI / 2; } return new MeshStandardMaterial({ map: texture, color: '#d2cdc9', roughness: 0.5, envMapIntensity: 0.45 }); };
  const g = new Group(), face = veneer(slice, true), top = veneer(slice), whole = veneer(photo), steel = plain('#c9cbcc', 0.25, 0.9), amber = plain('#c98a3c', 0.35, 0.2), inside = plain('#8b6a5a', 0.7);
  const slab = 0.036, leg = 0.026, under = h - slab, pw = Math.min(0.4, w * 0.33), px = w / 2 - 0.035 - leg - pw / 2, ph = under * 0.66, z = d / 2 - 0.035;
  box(g, whole, [w, slab, d], [0, h - slab / 2, 0]);
  for (const s of [-1, 1]) box(g, face, [leg, under, d - 0.05], [s * (w / 2 - 0.035 - leg / 2), under / 2, 0]);
  box(g, top, [w - 0.1, under * 0.5, 0.018], [0, under * 0.75, -d / 2 + 0.06]);
  box(g, face, [pw, ph, d - 0.09], [px, under - ph / 2, -0.01]);
  for (let i = 0; i < 3; i++) {
    drawer(g, top, inside, null, [pw - 0.008, ph / 3 - 0.006, d * 0.7], [px, under - ph / 6 - i * ph / 3, z], 0.26 + i * 0.22);
    // Small round knobs, steel around amber.
    const front = g.children.at(-1);
    rod(front, steel, 0.008, 0.022, [0, 0, 0.028], 'z'); rod(front, steel, 0.015, 0.01, [0, 0, 0.042], 'z'); rod(front, amber, 0.011, 0.012, [0, 0, 0.043], 'z');
  }
  return g;
}

function tv({ w = 1.7, d = 0.4, h = 1.45 }) {
  const g = new Group(), oak = '#b0652f', face = wood(oak), top = wood(oak, true), white = plain('#e6e3dc', 0.5), metal = plain('#6b6d70', 0.35, 0.8), inside = plain('#d8c3a5', 0.7), dark = plain('#3a2415', 0.9);
  const t = 0.022, tower = w * 0.27, left = -w / 2, base = Math.min(0.32, h * 0.23), bench = Math.min(0.2, h * 0.14), z = d / 2, shelf = h * 0.58;
  // Back panel with two open shelves above a third one that rests on the side panel.
  box(g, face, [tower, h - base, t], [left + tower / 2, base + (h - base) / 2, -z + t / 2]);
  for (const y of [0.74, 0.88]) box(g, top, [tower + 0.05, t, d * 0.55], [left + tower / 2 + 0.025, h * y, -z + d * 0.28]);
  box(g, top, [tower + 0.05, t, d * 0.62], [left + tower / 2 + 0.025, shelf, -z + d * 0.31]);
  box(g, face, [t, shelf - base, d * 0.62], [left + t / 2, base + (shelf - base) / 2, -z + d * 0.31]);
  // Low base across the full width: a drawer at each end and an open space between them.
  const plinth = 0.045, wide = w * 0.36, narrow = w * 0.25, high = base - plinth - t;
  box(g, top, [w, t, d], [0, base - t / 2, 0]);
  box(g, face, [w - 0.02, plinth, d - 0.03], [0, plinth / 2, 0]);
  box(g, dark, [w - 0.04, high, t], [0, plinth + high / 2, -z + t]);
  for (const x of [left + t / 2, left + wide, w / 2 - narrow, w / 2 - t / 2]) box(g, face, [t, high, d - 0.01], [x, plinth + high / 2, 0]);
  drawer(g, white, inside, metal, [wide - t * 1.6, high - 0.012, d * 0.7], [left + wide / 2 + t / 4, plinth + high / 2, z - 0.022]);
  drawer(g, white, inside, metal, [narrow - t * 1.6, high - 0.012, d * 0.66], [w / 2 - narrow / 2 - t / 4, plinth + high / 2, z - 0.022]);
  // Raised shelf for the television, with two open spaces under it.
  const long = w * 0.6, from = w / 2 - long;
  box(g, top, [long, t, d * 0.86], [w / 2 - long / 2, base + bench - t / 2, -0.02]);
  box(g, dark, [long - t, bench - t, t / 2], [w / 2 - long / 2, base + (bench - t) / 2, -z + t]);
  for (const x of [from + t / 2, w / 2 - long * 0.46, w / 2 - t / 2]) box(g, face, [t, bench - t, d * 0.86], [x, base + (bench - t) / 2, -0.02]);
  return g;
}

function bed({ w = 1.6, d = 2, h = 1.14 }) {
  const g = new Group(), tone = '#67636f', cloth = plain(tone, 0.95), seam = plain(mix(tone, -0.3), 1), white = plain('#e9edf4', 0.9), grey = plain('#8f96a6', 0.95), black = plain('#1f1c1a', 0.8);
  const outer = w + 0.14, length = d + 0.18, rail = 0.35, foot = 0.04, z = length / 2;
  // Upright padded panels inside a narrow border.
  const padded = (width, height, low, atZ, thick, n) => {
    const edge = 0.028, step = (width - edge * 2) / n;
    box(g, seam, [width - 0.01, height - 0.01, thick * 0.6], [0, low + height / 2, atZ]);
    for (let i = 0; i < n; i++) box(g, cloth, [step - 0.004, height - edge * 1.4, thick], [-width / 2 + edge + step * (i + 0.5), low + height / 2 - edge * 0.3, atZ], 0.022);
    for (const s of [-1, 1]) box(g, cloth, [edge, height, thick * 0.95], [s * (width / 2 - edge / 2), low + height / 2, atZ], 0.01);
    box(g, cloth, [width, edge, thick * 0.95], [0, low + height - edge / 2, atZ], 0.01);
  };
  padded(w + 0.02, h - foot, foot, -z + 0.05, 0.1, 9);
  padded(outer, rail, foot, z - 0.045, 0.09, 9);
  for (const s of [-1, 1]) box(g, cloth, [0.08, rail - 0.03, length - 0.16], [s * (outer / 2 - 0.04), foot + rail / 2 - 0.015, 0], 0.02);
  box(g, seam, [outer - 0.1, 0.1, length - 0.14], [0, foot + 0.16, 0]);
  // Mattress: white quilted top, grey side.
  box(g, grey, [w - 0.02, 0.2, d - 0.01], [0, foot + 0.32, 0.01], 0.03);
  box(g, white, [w - 0.015, 0.06, d - 0.005], [0, foot + 0.445, 0.01], 0.03);
  for (const s of [-1, 1]) for (const e of [-1, 1]) box(g, black, [0.06, foot, 0.06], [s * (outer / 2 - 0.08), foot / 2, e * (z - 0.1)]);
  return g;
}

const defaults = { photo: { d: 0.5 }, desk: { w: 1.2, d: 0.6, h: 0.8 }, tv: { w: 1.7, d: 0.4, h: 1.45 }, bed: { w: 1.6, d: 2, h: 1.14 } };
const makers = { desk, tv, bed };

export function makeModel({ shape, size }, faces) {
  const dims = { ...defaults[shape], ...Object.fromEntries(Object.entries(size).filter(([, value]) => value)) };
  if (shape === 'photo') return { model: photoBox(dims, faces), dims };
  return { model: makers[shape](dims, faces), dims: shape === 'bed' ? { w: dims.w + 0.14, d: dims.d + 0.18, h: dims.h } : dims };
}

// The same black figure the guide uses, standing flat and always facing the buyer, to judge size against.
export function makePerson() {
  const canvas = document.createElement('canvas'), scale = 6;
  canvas.width = FIGURE.width * scale; canvas.height = FIGURE.height * scale;
  const pen = canvas.getContext('2d');
  pen.scale(scale, scale); pen.fillStyle = '#17231b';
  for (const path of figure) pen.fill(new Path2D(path));
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const mesh = new Mesh(new PlaneGeometry(FIGURE.width / 100, FIGURE.height / 100), new MeshBasicMaterial({ map: texture, transparent: true, alphaTest: 0.4, toneMapped: false }));
  mesh.position.y = FIGURE.height / 200;
  const g = new Group();
  g.add(mesh);
  return g;
}
