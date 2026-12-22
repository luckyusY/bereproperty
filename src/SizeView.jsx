import React from 'react';
import { figure, FIGURE } from './figure.js';
import { cm } from './shapes.js';

// Drawn from the shop's measurements alone, so it is right for every product that has them.
export default function SizeView({ size, name }) {
  const w = size.w * 100, h = size.h * 100, tallest = Math.max(h, FIGURE.height), gap = Math.max(12, w * 0.08), text = Math.max(w + FIGURE.width, tallest) * 0.045;
  const total = FIGURE.width + gap + w, side = text * 4.6, x = FIGURE.width + gap;
  return <div className="size-view">
    <svg viewBox={`${-side * 0.3} ${-text * 1.5} ${total + side * 1.3} ${tallest + text * 4}`} role="img" aria-label={`${name} is ${cm(size.w)} wide and ${cm(size.h)} high, drawn beside a woman who is ${FIGURE.height} cm tall`}>
      <line x1={-side * 0.3} x2={total + side} y1={tallest} y2={tallest} className="size-floor"/>
      <g transform={`translate(0 ${tallest - FIGURE.height})`} className="size-woman">{figure.map(path => <path key={path} d={path}/>)}</g>
      <rect x={x} y={tallest - h} width={w} height={h} rx={Math.min(w, h) * 0.02} className="size-box"/>
      <text x={x + w / 2} y={tallest + text * 1.7} fontSize={text} textAnchor="middle"><tspan>Width </tspan><tspan className="is-number">{cm(size.w)}</tspan></text>
      <text x={x + w + text * 0.6} y={tallest - h / 2 + text * 0.35} fontSize={text}><tspan>Height</tspan><tspan x={x + w + text * 0.6} dy={text * 1.2} className="is-number">{cm(size.h)}</tspan></text>
    </svg>
    <p className="view3d-note">Drawn to scale from the shop’s measurements. The woman is {FIGURE.height} cm tall.{size.d ? ` It is ${cm(size.d)} deep.` : ''}</p>
  </div>;
}
