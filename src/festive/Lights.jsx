import React, { useId } from 'react';
import { Lightbulb, LightbulbOff } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { useStill } from './still.js';

// A bulb is drawn twice: once switched off, and once glowing on top. Only the glowing drawing fades in and out, in four groups that take turns,
// like the four wires inside a real string of lights. The programme itself is in the styles, under "lights-0" to "lights-3".
export const GLOW = ['#ffc83d', '#ff6b52', '#5fdc8c', '#6bc8ff'];
export const DARK = ['#7a5410', '#7c2417', '#14623a', '#1c5177'];
export const DROP = 'M-7.500 6Q-7.500 0 0 0T7.500 6Q7.500 15 0 22Q-7.500 15-7.500 6Z';

// Lights at given places on a picture: [x, y, turn] for a hanging bulb, [x, y] for a small light in a tree.
export function PictureLights({ box, points, size = 1, className = '' }) {
  const id = useId();
  const at = ([x, y, turn = 0]) => `translate(${x} ${y}) rotate(${turn}) scale(${size})`;
  const layer = (key, children, group) => <svg key={key} className={`picture-lights ${className} ${group}`} viewBox={box} aria-hidden="true">{children}</svg>;
  return <>
    {layer('off', points.map((point, index) => point.length > 2 && <g key={index} transform={at(point)}><rect x="-4.500" y="-6" width="9" height="8" rx="2" fill="#2c1a14"/><path d={DROP} fill={DARK[index % 4]}/></g>), '')}
    {GLOW.map((colour, group) => layer(group, <>
      <radialGradient id={`${id}${group}`}><stop offset="0" stopColor={colour} stopOpacity=".78"/><stop offset=".35" stopColor={colour} stopOpacity=".3"/><stop offset="1" stopColor={colour} stopOpacity="0"/></radialGradient>
      {points.map((point, index) => index % 4 === group && <g key={index} transform={at(point)}>{point.length > 2
        ? <><circle cy="9" r="42" fill={`url(#${id}${group})`}/><path d={DROP} fill={colour}/><path d="M-3.500 6Q-3.500 3-1 3" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" fill="none"/></>
        : <><circle r="19" fill={`url(#${id}${group})`}/><circle r="4.200" fill="#fff6dc"/></>}</g>)}
    </>, `lights-${group}`))}
  </>;
}

// One swag of the garland: eight bulbs on a wire that hangs between two hooks. It repeats, so the garland is as long as its place.
const SWAG = 304, STEP = SWAG / 8;
const sag = x => 5 + 20 * Math.sin(Math.PI * x / SWAG);
const swag = group => {
  const bulbs = Array.from({ length: 8 }, (_, index) => ({ index, x: STEP * (index + 0.5), turn: Math.atan(20 * Math.PI / SWAG * Math.cos(Math.PI * STEP * (index + 0.5) / SWAG)) * 180 / Math.PI })).filter(({ index }) => group === undefined || index % 4 === group);
  const at = ({ x, turn }) => `translate(${x.toFixed(1)} ${sag(x).toFixed(1)}) rotate(${turn.toFixed(1)})`;
  const wire = `M0 5${Array.from({ length: 19 }, (_, step) => { const x = SWAG * (step + 1) / 19; return `L${x.toFixed(1)} ${sag(x).toFixed(1)}`; }).join('')}`;
  const drawing = group === undefined
    ? `<path d="${wire}" fill="none" stroke="#6f8a78" stroke-width="2"/><circle cy="5" r="3.500" fill="#f0b45c"/><circle cx="${SWAG}" cy="5" r="3.500" fill="#f0b45c"/>${bulbs.map(bulb => `<g transform="${at(bulb)}"><rect x="-3.500" y="-2" width="7" height="6" rx="1.500" fill="#4a6153"/><path transform="translate(0 3) scale(.82)" d="${DROP}" fill="${DARK[bulb.index % 4]}"/></g>`).join('')}`
    : `<radialGradient id="g"><stop offset="0" stop-color="${GLOW[group]}" stop-opacity=".62"/><stop offset=".4" stop-color="${GLOW[group]}" stop-opacity=".2"/><stop offset="1" stop-color="${GLOW[group]}" stop-opacity="0"/></radialGradient>${bulbs.map(bulb => `<g transform="${at(bulb)}"><circle cy="11" r="27" fill="url(#g)"/><path transform="translate(0 3) scale(.82)" d="${DROP}" fill="${GLOW[group]}"/><path d="M-3 8Q-3 5.500-1 5.500" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none"/></g>`).join('')}`;
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SWAG} 66">${drawing}</svg>`)}")`;
};
const layers = [undefined, 0, 1, 2, 3].map(swag);
export default function Garland({ className = '' }) {
  return <div className={`garland ${className}`} aria-hidden="true">{layers.map((image, index) => <i key={index} className={index ? `lights-${index - 1}` : ''} style={{ backgroundImage: image }}/>)}</div>;
}

// Anyone can stop everything that moves for decoration. It is remembered on this device.
export function LightSwitch() {
  const [still, setStill] = useStill();
  if (useReducedMotion()) return null;
  return <button type="button" className="light-switch" onClick={() => setStill(!still)}>{still ? <><Lightbulb size={17}/> Turn the lights on</> : <><LightbulbOff size={17}/> Stop the lights</>}</button>;
}
