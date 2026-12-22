import React, { useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Cube } from './ProductBadge.jsx';
import { imageUrl } from './data.js';
import { isFront, loadPhoto, straighten } from './straighten.js';

const corners = ['Top left', 'Top right', 'Bottom right', 'Bottom left'];
const first = [0.15, 0.12, 0.85, 0.12, 0.85, 0.88, 0.15, 0.88];

// The seller puts a dot on each corner of the front. That is all the site needs to show the real product in 3D.
export default function FrontMarker({ photos, size, value, onChange }) {
  const photo = photos.find(item => item.key === value?.key);
  const [image, setImage] = useState(null);
  const [held, setHeld] = useState(-1);
  const board = useRef(null), result = useRef(null);
  const sized = [size.width, size.depth, size.height].every(side => Number(side) > 0);
  const url = photo && (photo.file ? photo.url : imageUrl(photo.url, 1600));
  const right = Boolean(value) && isFront(value.points);

  useEffect(() => {
    if (!url) return setImage(null);
    let active = true;
    loadPhoto(url).then(loaded => active && setImage(loaded)).catch(() => active && setImage(null));
    return () => { active = false; };
  }, [url]);
  // The straightened front, redrawn once the finger lets go.
  useEffect(() => {
    if (!image || !right || held >= 0 || !result.current) return;
    const detail = 320 / Math.max(size.width, size.height), flat = straighten(image, value.points, size.width * detail, size.height * detail);
    result.current.width = flat.width; result.current.height = flat.height;
    result.current.getContext('2d').drawImage(flat, 0, 0);
  }, [image, value, held, right, size.width, size.height]);

  const place = (corner, x, y) => onChange({ ...value, points: value.points.map((point, i) => i === corner * 2 ? Math.max(0, Math.min(1, x)) : i === corner * 2 + 1 ? Math.max(0, Math.min(1, y)) : point) });
  // A close-up of the spot under the finger.
  const loupe = (x, y) => { const wide = board.current.clientWidth * 2.6, high = board.current.clientHeight * 2.6; return { [x > 0.5 ? 'left' : 'right']: 8, backgroundImage: `url("${url}")`, backgroundSize: `${wide}px ${high}px`, backgroundPosition: `${58 - x * wide}px ${58 - y * high}px` }; };
  function drag(event) {
    if (held < 0) return;
    const box = board.current.getBoundingClientRect();
    place(held, (event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height);
  }
  function nudge(event, corner) {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!step) return;
    event.preventDefault();
    place(corner, value.points[corner * 2] + step[0] * 0.004, value.points[corner * 2 + 1] + step[1] * 0.004);
  }

  return <fieldset className="front-marker"><legend>Show it in 3D (optional)</legend>
    {!photo ? <>
      <p>For products with a flat front, like a wardrobe, cabinet or fridge. Buyers can turn it around with your own photo on it.</p>
      <button type="button" className="button-outline" disabled={!sized || !photos.length} onClick={() => onChange({ key: photos[0].key, points: first })}><Cube/> Make it 3D</button>
      {(!sized || !photos.length) && <small>First add {!photos.length ? 'a photo' : ''}{!photos.length && !sized ? ' and ' : ''}{!sized ? 'all three sizes' : ''}.</small>}
    </> : <>
      <p>Move the 4 dots onto the 4 corners of the front.</p>
      {photos.length > 1 && <div className="front-photos" role="group" aria-label="Which photo shows the front">{photos.map((item, i) => <button type="button" key={item.key} aria-pressed={item.key === photo.key} aria-label={`Use photo ${i + 1}`} onClick={() => item.key !== photo.key && onChange({ key: item.key, points: first })}><img src={item.file ? item.url : imageUrl(item.url, 160)} alt=""/></button>)}</div>}
      <div className="front-board" ref={board} onPointerMove={drag} onPointerUp={() => setHeld(-1)} onPointerCancel={() => setHeld(-1)}>
        <img src={url} alt="" draggable={false}/>
        <svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"><polygon points={value.points.join(' ')} className={right ? '' : 'is-wrong'}/></svg>
        {corners.map((label, i) => <button type="button" key={label} className={held === i ? 'is-held' : ''} style={{ left: `${value.points[i * 2] * 100}%`, top: `${value.points[i * 2 + 1] * 100}%` }} aria-label={`${label} corner. Use the arrow keys to move it.`} onKeyDown={event => nudge(event, i)} onPointerDown={event => { event.preventDefault(); event.currentTarget.focus(); board.current.setPointerCapture(event.pointerId); setHeld(i); }}/>)}
        {held >= 0 && <span className="front-loupe" aria-hidden="true" style={loupe(value.points[held * 2], value.points[held * 2 + 1])}/>}
      </div>
      <div className="front-result">
        {right ? <><canvas ref={result}/><p><b>This is the front buyers will see.</b> If it looks bent or shows the wall, move the dots.</p></> : <p role="status">The dots are crossed. Put each one on its own corner.</p>}
      </div>
      <button type="button" className="front-remove" onClick={() => onChange(null)}><Trash2 size={16}/> No 3D for this product</button>
    </>}
  </fieldset>;
}
