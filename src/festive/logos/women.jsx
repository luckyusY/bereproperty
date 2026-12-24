import React from 'react';
import { At, End, Flower, Hang, LEAF, Round, Wire } from '../parts.jsx';

const petals = Array.from({ length: 10 }, (_, index) => index * 36);
const crown = [[10, 9, 0.95, '#f2a93b'], [29, 0, 1.15, '#8a4fb0'], [51, -4, 1.4, '#e25b7a'], [73, 0, 1.15, '#8a4fb0'], [91, 9, 0.95, '#f2a93b']];
export default {
  hat: <>{[[20, 2, -50], [40, -4, -20], [62, -4, 24], [82, 2, 52]].map(([x, y, r]) => <path key={x} d={LEAF} transform={`translate(${x} ${y}) rotate(${r}) scale(.75)`} fill="#3c8a45"/>)}{crown.map(([x, y, s, fill]) => <At key={x} x={x} y={y}><Flower s={s} fill={fill} heart="#fff2c9"/></At>)}</>,
  name: <>
    <Wire colour="#3c8a45"/><Hang>{index => index % 2 ? <path d={LEAF} transform="rotate(180) scale(.72)" fill="#3c8a45"/> : <At y={5}><Flower s={0.78} fill={['#8a4fb0', '#e25b7a', '#f2a93b'][index / 2 % 3]} heart="#fff2c9"/></At>}</Hang>
    <Round fill="#6b3a92" className="brand-turn">{petals.map(angle => <ellipse key={angle} transform={`rotate(${angle})`} cy="-23" rx="8.500" ry="14" fill="#9a63c4" stroke="#6b3a92" strokeWidth="1.500"/>)}<circle r="13" fill="#ffd25e"/></Round>
    <End y={-14}><Flower s={1.15}/></End>
  </>,
};
