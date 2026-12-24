import React from 'react';
import { At, End, Flower, Hang, Heart, Round, Tulip, Wire } from '../parts.jsx';

export default {
  hat: <>{[[30, -13, -18, '#f2a93b'], [70, -13, 18, '#8a4fb0'], [50, -22, 0, '#e25b7a']].map(([x, y, r, fill]) => <At key={x} x={x} y={y} r={r}><Tulip fill={fill} stem={26}/></At>)}<path d="M50 6C36-5 28 0 30 7S42 14 50 6C58 14 68 14 70 7S64-5 50 6Z" fill="#e25b7a"/><circle cx="50" cy="6" r="5" fill="#b93b5a"/></>,
  name: <>
    <Wire/><Hang>{index => index % 2 ? <Heart y={12} s={0.68} fill="#e25b7a"/> : <At y={8}><Flower s={0.76} fill={index % 4 ? '#8a4fb0' : '#f2a93b'} heart="#fff2c9"/></At>}</Hang>
    <Round fill="#e25b7a" className="brand-beat"><Heart s={1.25} fill="#fff" y={2}/><Heart s={0.6} fill="#e25b7a" y={1}/></Round>
    <End y={-20}><Tulip fill="#e25b7a"/></End>
  </>,
};
