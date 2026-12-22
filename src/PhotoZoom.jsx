import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Minus, Plus, X } from 'lucide-react';
import { photoReady } from './components.jsx';
import { imageUrl } from './data.js';

const MOST = 4;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

// Any photo, full screen. Two fingers, a double tap, the wheel or the buttons bring it closer; a swipe shows the next one.
export default function PhotoZoom({ images, start, name, onClose }) {
  const [index, setIndex] = useState(start);
  const [near, setNear] = useState(false);
  const dialog = useRef(null), stage = useRef(null), photo = useRef(null);
  const at = useRef({ scale: 1, x: 0, y: 0 }), fingers = useRef(new Map()), trip = useRef({});

  const apply = (smooth) => {
    const box = stage.current.getBoundingClientRect(), { scale } = at.current;
    const width = photo.current.offsetWidth * scale, height = photo.current.offsetHeight * scale;
    const roomX = Math.max(0, (width - box.width) / 2), roomY = Math.max(0, (height - box.height) / 2);
    if (scale > 1) { at.current.x = clamp(at.current.x, -roomX, roomX); at.current.y = clamp(at.current.y, -roomY, roomY); }
    photo.current.style.transition = smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'transform .22s ease-out' : 'none';
    photo.current.style.transform = `translate(${at.current.x}px, ${at.current.y}px) scale(${scale})`;
    setNear(scale > 1.02);
  };
  const zoom = (scale, clientX, clientY, smooth = true) => {
    const box = stage.current.getBoundingClientRect(), old = at.current, next = clamp(scale, 1, MOST);
    const px = (clientX ?? box.left + box.width / 2) - box.left - box.width / 2, py = (clientY ?? box.top + box.height / 2) - box.top - box.height / 2;
    at.current = next === 1 ? { scale: 1, x: 0, y: 0 } : { scale: next, x: px - (px - old.x) * next / old.scale, y: py - (py - old.y) * next / old.scale };
    apply(smooth);
  };
  const show = next => { if (next < 0 || next >= images.length) return apply(true); at.current = { scale: 1, x: 0, y: 0 }; apply(); setIndex(next); };

  useEffect(() => {
    const element = dialog.current, area = stage.current;
    element.showModal();
    const wheel = event => { event.preventDefault(); zoom(at.current.scale * (event.deltaY < 0 ? 1.2 : 1 / 1.2), event.clientX, event.clientY, false); };
    area.addEventListener('wheel', wheel, { passive: false });
    return () => { area.removeEventListener('wheel', wheel); element.close(); };
  }, []);

  const middle = () => { const [a, b] = [...fingers.current.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, apart: Math.hypot(a.x - b.x, a.y - b.y) }; };
  function down(event) {
    stage.current.setPointerCapture(event.pointerId);
    fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (fingers.current.size === 2) trip.current = { pinch: middle().apart / at.current.scale, moved: true };
    else trip.current = { x: event.clientX, y: event.clientY, moved: false, before: trip.current.tap };
  }
  function move(event) {
    const finger = fingers.current.get(event.pointerId);
    if (!finger) return;
    const dx = event.clientX - finger.x, dy = event.clientY - finger.y;
    finger.x = event.clientX; finger.y = event.clientY;
    if (fingers.current.size === 2) { const { x, y, apart } = middle(); return zoom(apart / trip.current.pinch, x, y, false); }
    if (Math.hypot(event.clientX - trip.current.x, event.clientY - trip.current.y) > 8) trip.current.moved = true;
    if (!trip.current.moved) return;
    at.current.x += dx;
    if (at.current.scale > 1) at.current.y += dy;
    apply();
  }
  function up(event) {
    if (!fingers.current.delete(event.pointerId) || fingers.current.size) return;
    const { moved, x, before } = trip.current;
    if (!moved) {
      const twice = before && Date.now() - before < 320;
      trip.current = { tap: twice ? 0 : Date.now() };
      if (twice) zoom(at.current.scale > 1 ? 1 : 2.6, event.clientX, event.clientY);
      return;
    }
    if (at.current.scale > 1) return;
    const gone = event.clientX - x;
    at.current.x = 0;
    if (Math.abs(gone) > 60) show(index + (gone < 0 ? 1 : -1)); else apply(true);
  }
  function onKeyDown(event) {
    if (event.key === 'ArrowLeft') show(index - 1);
    if (event.key === 'ArrowRight') show(index + 1);
    if (event.key === '+' || event.key === '=') zoom(at.current.scale * 1.5);
    if (event.key === '-') zoom(at.current.scale / 1.5);
  }

  return <dialog ref={dialog} className="photo-zoom" aria-label={`Photos of ${name}`} data-lenis-prevent onKeyDown={onKeyDown} onCancel={event => { event.preventDefault(); onClose(); }}>
    <div ref={stage} className={`zoom-stage ${near ? 'is-near' : ''}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <img key={images[index]} ref={photo} src={imageUrl(images[index], 2000)} alt={`${name}, photo ${index + 1} of ${images.length}`} draggable={false} onLoad={photoReady} style={{ backgroundImage: `url("${imageUrl(images[index], 1400)}"), url("${imageUrl(images[index], 220)}")` }}/>
    </div>
    <button type="button" className="zoom-close" onClick={onClose} aria-label="Close"><X size={22}/></button>
    <div className="zoom-bar">
      {images.length > 1 && <button type="button" disabled={index === 0} onClick={() => show(index - 1)} aria-label="Previous photo"><ArrowLeft size={20}/></button>}
      <button type="button" onClick={() => zoom(at.current.scale / 1.6)} disabled={!near} aria-label="Further away"><Minus size={20}/></button>
      <span role="status">{images.length > 1 ? `${index + 1} of ${images.length}` : near ? 'Drag to look around' : matchMedia('(hover: hover)').matches ? 'Double click to zoom' : 'Double tap to zoom'}</span>
      <button type="button" onClick={() => zoom(at.current.scale * 1.6)} aria-label="Closer"><Plus size={20}/></button>
      {images.length > 1 && <button type="button" disabled={index === images.length - 1} onClick={() => show(index + 1)} aria-label="Next photo"><ArrowRight size={20}/></button>}
    </div>
  </dialog>;
}
