import React, { useEffect, useRef, useState } from 'react';
import { BoxGeometry, DirectionalLight, DoubleSide, Group, HemisphereLight, Mesh, MeshBasicMaterial, NeutralToneMapping, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, ShadowMaterial, Vector3, WebGLRenderer } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { PersonStanding, RotateCcw, RotateCw, UnfoldHorizontal } from 'lucide-react';
import { makeModel, makePerson } from './models3d.js';
import { FIGURE } from './figure.js';
import { imageUrl } from './data.js';
import { StageWait } from './components.jsx';
import { cm } from './shapes.js';
import { edgeColour, loadPhoto, straighten } from './straighten.js';

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const FOV = 28;
const START = { yaw: -0.62, pitch: 0.24 };
// Room kept free for the Photo / 3D switch above the product and the hint below it.
const ABOVE = 62, BELOW = 52;
const lineMaterial = () => new MeshBasicMaterial({ color: '#17231b' });

// Cuts the front, and the side and top when the photo shows them, out of the shop's own photo.
async function facesOf({ size, photo, front, side, top, feet }) {
  const image = await loadPhoto(imageUrl(photo, 1600)), detail = 1100 / Math.max(size.w, size.h), deep = size.d || 0.5;
  const lid = top && straighten(image, top, size.w * 500, deep * 500);
  if (!front) return { top: lid };
  const flat = straighten(image, front, size.w * detail, size.h * detail);
  return { front: flat, edge: edgeColour(flat), feet, side: side && straighten(image, side, deep * 500, size.h * 500), top: lid };
}

// Draws one product. Frames are only drawn while something moves, so an open page does not drain the battery.
function createStage(host, view, faces, labels, onFail) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.toneMapping = NeutralToneMapping;
  host.append(renderer.domElement);
  renderer.domElement.addEventListener('webglcontextlost', event => { event.preventDefault(); onFail(); });

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.62;
  scene.add(new HemisphereLight('#ffffff', '#cfc7b4', 0.7));

  const { model, dims } = makeModel(view, faces);
  const { w, d, h } = dims;
  scene.add(model);
  const drawers = [];
  model.traverse(part => { if (part.userData.slide) drawers.push(part); });

  const reach = Math.max(w, d, h, 1.7) * 1.6;
  const sun = new DirectionalLight('#fff4e2', 2.1);
  sun.position.set(reach * 0.75, reach * 1.35, reach * 1.05);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 5;
  sun.shadow.normalBias = 0.012;
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.05, far: reach * 5 });
  scene.add(sun);
  const floor = new Mesh(new PlaneGeometry(40, 40), new ShadowMaterial({ opacity: 0.2 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // The buyer's own space: a wall on each side and the floor between them.
  const space = new Group(), wallMaterial = new MeshBasicMaterial({ color: '#1b7043', transparent: true, opacity: 0.38, side: DoubleSide, depthWrite: false });
  const walls = [-1, 1].map(s => { const wall = new Mesh(new PlaneGeometry(d + 0.3, h * 1.04), wallMaterial); wall.rotation.y = Math.PI / 2; wall.position.set(s, h * 0.52, 0.08); space.add(wall); return wall; });
  const strip = new Mesh(new PlaneGeometry(1, d + 0.3), wallMaterial);
  strip.rotation.x = -Math.PI / 2;
  strip.position.set(0, 0.002, 0.08);
  space.add(strip);
  space.visible = false;
  scene.add(space);
  let spaceWidth = 0;

  const person = makePerson();
  const personX = -(w / 2 + 0.42);
  person.position.set(personX, 0, Math.min(0, d / 2 - 0.3));
  person.visible = false;
  scene.add(person);

  // Measurement lines, only for sides the shop has stated.
  const known = view.size;
  const thick = Math.max(w, d, h) * 0.0035;
  const gap = Math.max(w, d, h) * 0.055;
  const rulers = Object.entries({ w: known.w, d: known.d, h: known.h }).filter(([, length]) => length).map(([side, length]) => {
    const group = new Group(), material = lineMaterial(), cap = gap * 0.55;
    const bar = (size, at) => { const mesh = new Mesh(new BoxGeometry(...size), material); mesh.position.set(...at); group.add(mesh); };
    if (side === 'w') { bar([length, thick, thick], [0, 0, 0]); for (const s of [-1, 1]) bar([thick, thick, cap], [s * length / 2, 0, 0]); }
    if (side === 'd') { bar([thick, thick, length], [0, 0, 0]); for (const s of [-1, 1]) bar([cap, thick, thick], [0, 0, s * length / 2]); }
    if (side === 'h') { bar([thick, length, thick], [0, 0, 0]); for (const s of [-1, 1]) bar([cap, thick, cap], [0, s * length / 2, 0]); }
    scene.add(group);
    return { side, group, label: labels[side] };
  });

  const camera = new PerspectiveCamera(FOV, 1, 0.05, 80);
  const now = { yaw: still ? START.yaw : START.yaw - 1.5, pitch: START.pitch, zoom: 1, open: 0, x: 0, y: h / 2, across: 1, tall: h };
  const goal = { ...START, zoom: 1, open: 0, x: 0, y: h / 2, across: 1, tall: h };
  let width = 1, height = 1, frame = 0, visible = true, last = 0;

  function fit() {
    const side = Math.max(w, Math.min(spaceWidth, w * 1.8)) / 2, left = person.visible ? person.position.x - 0.3 : -side, right = side, top = person.visible ? Math.max(h, FIGURE.height / 100) : h;
    goal.x = (left + right) / 2;
    goal.y = top / 2;
    goal.across = Math.hypot(right - left, d + goal.open * d * 0.6) / 2 + (rulers.length ? gap : 0);
    goal.tall = top;
  }
  function place() {
    const half = Math.tan((FOV * Math.PI) / 360), free = Math.max(80, height - ABOVE - BELOW);
    const upright = (now.tall / 2) * Math.cos(now.pitch) + now.across * Math.sin(now.pitch);
    const metresPerPixel = Math.max(now.across / (width / 2), upright / (free / 2)) * 1.1;
    const distance = (metresPerPixel * height) / 2 / half / now.zoom;
    const across = Math.cos(now.pitch) * distance;
    camera.position.set(now.x + Math.sin(now.yaw) * across, now.y + Math.sin(now.pitch) * distance, Math.cos(now.yaw) * across);
    camera.lookAt(now.x, now.y, 0);
    person.rotation.y = now.yaw;
    const sx = Math.sin(now.yaw) >= 0 ? 1 : -1, sz = Math.cos(now.yaw) >= 0 ? 1 : -1;
    const placed = [];
    for (const { side, group, label } of rulers) {
      if (side === 'w') group.position.set(0, thick, sz * (d / 2 + gap));
      if (side === 'd') group.position.set(sx * (w / 2 + gap), thick, 0);
      if (side === 'h') group.position.set(-sx * (w / 2 + gap), h / 2, sz * (d / 2));
      const point = new Vector3().copy(group.position).project(camera);
      // Keep every label whole inside the picture.
      const x = clamp((point.x + 1) * width / 2, label.offsetWidth / 2 + 6, width - label.offsetWidth / 2 - 6);
      let y = clamp((1 - point.y) * height / 2, label.offsetHeight / 2 + 6, height - label.offsetHeight / 2 - 6);
      for (const other of placed) if (Math.abs(other.x - x) < (other.wide + label.offsetWidth) / 2 + 4 && Math.abs(other.y - y) < label.offsetHeight + 3) y = other.y + label.offsetHeight + 4;
      placed.push({ x, y, wide: label.offsetWidth });
      label.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      // Seen end-on, a side has no readable length.
      const faint = (side === 'w' && Math.abs(Math.cos(now.yaw)) < 0.28) || (side === 'd' && Math.abs(Math.sin(now.yaw)) < 0.28);
      group.visible = !faint;
      label.style.opacity = faint ? 0 : 1;
    }
  }
  function draw(time) {
    frame = 0;
    const step = still ? 1 : 1 - Math.exp(-Math.min(0.05, (time - last) / 1000 || 0.016) * 7);
    last = time;
    let moving = false;
    for (const key of Object.keys(goal)) {
      const left = goal[key] - now[key];
      if (Math.abs(left) > 0.0008) { now[key] += left * step; moving = true; } else now[key] = goal[key];
    }
    for (const part of drawers) part.position.z = part.userData.slide.from + part.userData.slide.by * now.open;
    place();
    renderer.render(scene, camera);
    if (moving) wake();
  }
  function wake() { if (!frame && visible) frame = requestAnimationFrame(draw); }

  const resize = new ResizeObserver(() => {
    if (!host.clientWidth || !host.clientHeight) return;
    width = host.clientWidth; height = host.clientHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.setViewOffset(width, height, 0, (BELOW - ABOVE) / 2, width, height);
    camera.updateProjectionMatrix();
    wake();
  });
  resize.observe(host);
  const onScreen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) wake(); });
  onScreen.observe(host);

  // One finger turns the product; moving up or down still scrolls the page. Two fingers zoom.
  const fingers = new Map();
  let spread = 0;
  const distance = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const down = event => { fingers.set(event.pointerId, { x: event.clientX, y: event.clientY }); host.setPointerCapture(event.pointerId); if (fingers.size === 2) spread = distance() / goal.zoom; };
  const move = event => {
    const finger = fingers.get(event.pointerId);
    if (!finger) return;
    const dx = event.clientX - finger.x, dy = event.clientY - finger.y;
    finger.x = event.clientX; finger.y = event.clientY;
    if (fingers.size === 2) goal.zoom = clamp(distance() / spread, 0.8, 2.2);
    else { goal.yaw -= dx * 0.0095; goal.pitch = clamp(goal.pitch + dy * 0.006, 0.02, 1.15); }
    wake();
  };
  const up = event => fingers.delete(event.pointerId);
  host.addEventListener('pointerdown', down);
  host.addEventListener('pointermove', move);
  host.addEventListener('pointerup', up);
  host.addEventListener('pointercancel', up);

  fit();
  Object.assign(now, { x: goal.x, y: goal.y, across: goal.across, tall: goal.tall });
  wake();
  return {
    hasDrawers: drawers.length > 0,
    turn(by) { goal.yaw += by; wake(); },
    setOpen(open) { goal.open = open ? 1 : 0; if (open) goal.yaw = Math.round((goal.yaw - START.yaw) / (Math.PI * 2)) * Math.PI * 2 + START.yaw; fit(); wake(); },
    setPerson(show) { person.visible = show; fit(); wake(); },
    setSpace(metres) {
      spaceWidth = metres; space.visible = metres > 0;
      if (metres) { walls[0].position.x = -metres / 2; walls[1].position.x = metres / 2; strip.scale.x = metres; wallMaterial.color.set(metres >= w - 0.0001 ? '#1b7043' : '#c2371c'); }
      person.position.x = Math.min(personX, -metres / 2 - 0.38); fit(); wake();
    },
    destroy() {
      cancelAnimationFrame(frame); visible = false; resize.disconnect(); onScreen.disconnect();
      host.removeEventListener('pointerdown', down); host.removeEventListener('pointermove', move); host.removeEventListener('pointerup', up); host.removeEventListener('pointercancel', up);
      scene.traverse(part => { part.geometry?.dispose(); [part.material].flat().forEach(material => { material?.map?.dispose(); material?.dispose(); }); });
      room.dispose(); environment.dispose(); pmrem.dispose(); renderer.dispose(); renderer.domElement.remove();
    },
  };
}

const sides = { w: 'Width', d: 'Depth', h: 'Height' };

export default function Product3D({ name, view, onFail }) {
  const host = useRef(null), stage = useRef(null), labels = useRef({});
  const [hasDrawers, setHasDrawers] = useState(false);
  const [open, setOpen] = useState(false);
  const [person, setPerson] = useState(false);
  const [space, setSpace] = useState('');
  const [touched, setTouched] = useState(false);
  const [ready, setReady] = useState(false);
  const { size } = view;
  // Standing a person beside it is only honest when the shop has stated the width and height.
  const toScale = Boolean(size.w && (size.h || size.d));
  // Beds are sold by mattress size and the frame is wider, so a yes or no on fit could be wrong.
  const bed = view.shape === 'bed';
  const key = JSON.stringify(view);

  useEffect(() => {
    setOpen(false); setPerson(false); setSpace('');
    setReady(false);
    let active = true;
    (async () => {
      const faces = view.front || view.top ? await facesOf(view) : null;
      if (!active) return;
      stage.current = createStage(host.current, view, faces, labels.current, onFail);
      setHasDrawers(stage.current.hasDrawers); setReady(true);
    })().catch(() => active && onFail());
    return () => { active = false; stage.current?.destroy(); stage.current = null; };
  }, [key]);

  const spare = Number(space) - Math.round((size.w || 0) * 100);
  const turn = by => { setTouched(true); stage.current?.turn(by); };
  function onKeyDown(event) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault(); turn(event.key === 'ArrowLeft' ? -0.35 : 0.35);
  }
  const stated = Object.entries(sides).filter(([side]) => size[side]).map(([side, label]) => `${label.toLowerCase()} ${cm(size[side])}`).join(', ');

  return <div className="view3d">
    <div className="view3d-stage" ref={host} tabIndex={0} role="application" aria-label={`${name} in 3D${stated ? `, ${stated}` : ''}. Use the left and right arrow keys to turn it.`} onKeyDown={onKeyDown} onPointerDown={() => setTouched(true)}>
      {Object.entries(sides).map(([side, label]) => size[side] && <span key={side} className="view3d-size" aria-hidden="true" ref={element => { labels.current[side] = element; }}><i>{label}</i> {cm(size[side])}</span>)}
      {!ready && <StageWait photo={view.photo}/>}
      {ready && !touched && <p className="view3d-hint" aria-hidden="true"><i/>Drag to turn it</p>}
    </div>
    <div className="view3d-controls">
      <button type="button" className="view3d-turn" aria-label="Turn left" onClick={() => turn(-Math.PI / 4)}><RotateCcw size={19}/></button>
      <button type="button" className="view3d-turn" aria-label="Turn right" onClick={() => turn(Math.PI / 4)}><RotateCw size={19}/></button>
      {hasDrawers && <button type="button" aria-pressed={open} onClick={() => { setTouched(true); setOpen(!open); stage.current?.setOpen(!open); }}><UnfoldHorizontal size={18}/>{open ? 'Close drawers' : 'Open drawers'}</button>}
      {toScale && <button type="button" aria-pressed={person} onClick={() => { setPerson(!person); stage.current?.setPerson(!person); }}><PersonStanding size={18}/>{person ? 'Hide the woman' : 'Beside a woman'}</button>}
    </div>
    {toScale && !bed && <div className="view3d-fit">
      <label>Will it fit? Width of your space<span><input type="number" inputMode="numeric" min="1" max="2000" placeholder={String(Math.round(size.w * 100) + 20)} value={space} onChange={event => { setSpace(event.target.value); stage.current?.setSpace(Number(event.target.value) / 100 || 0); }}/> cm</span></label>
      <p role="status" className={space && spare < 0 ? 'is-tight' : ''}>{Number(space) > 0 && (spare < 0 ? `Too wide by ${-spare} cm.` : spare === 0 ? 'It fits exactly. Measure again before you order.' : `It fits, with ${spare} cm to spare.`)}</p>
    </div>}
    <p className="view3d-note">{person && `The woman is ${FIGURE.height} cm tall. `}{view.shape === 'photo' ? `${view.side ? 'The front, side and top are the shop’s own photo.' : 'The front is the shop’s own photo. The other sides are plain because the photo does not show them.'} ${size.d ? 'The sizes are from the shop.' : 'The depth is a guess, so ask the shop.'}` : `A drawing made from the photo. ${bed ? 'The sizes are for the mattress, so ask the shop how wide the frame is.' : size.w && size.d && size.h ? 'The sizes are from the shop.' : 'Labelled sizes are from the shop; the rest is a guess.'}`}</p>
  </div>;
}
