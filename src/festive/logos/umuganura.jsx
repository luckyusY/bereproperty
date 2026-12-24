import React from 'react';
import { At, End, Hang, LEAF, Round, Wire, starPath } from '../parts.jsx';

const seeds = [[0, -26], [-7, -20], [7, -20], [-10, -11], [0, -14], [10, -11], [-8, -2], [8, -2], [0, -4], [0, 6]];
export default {
  hat: <At x={50} y={3}><path d="M-38 3C-28-14-8-36 0-42 8-36 28-14 38 3Q0 13-38 3Z" fill="#f3e6cd" stroke="#c9a86a" strokeWidth="2.500"/><path d="M-29-7L-20-14-13-4-5-14 3-4 11-14 18-5 25-12 30-6" fill="none" stroke="#8a2f1c" strokeWidth="5" strokeLinejoin="round"/><path d="M-14-24L-7-28 0-22 7-28 14-24" fill="none" stroke="#17231b" strokeWidth="4" strokeLinejoin="round"/><circle cy="-42" r="5" fill="#8a2f1c"/></At>,
  name: <>
    <Wire colour="#8a6a3f"/><Hang>{index => index % 2 ? <path d="M-6 2C-14 8-12 24-3 25 3 26 5 21 3 17 1 14 4 11 6 8 8 2 0-3-6 2Z" fill="#8a2f1c"/> : <><ellipse cy="15" rx="7.500" ry="13" fill="#f2b02e"/><path d="M-3 7V23M3 7V23M-7 12H7M-7 18H7" stroke="#d9921a" strokeWidth="1.800"/><path d={LEAF} transform="translate(-2 30) rotate(-24) scale(.85)" fill="#5aa35b"/><path d={LEAF} transform="translate(2 30) rotate(24) scale(.85)" fill="#3c8a45"/></>}</Hang>
    <Round fill="#c9a86a" r={31} className="brand-turn"><circle r="28.500" fill="#f3e6cd"/><path d={starPath(12, 25, 17)} fill="#8a2f1c"/><circle r="15" fill="#f3e6cd"/><path d={starPath(8, 12, 6)} fill="#17231b"/></Round>
    <End y={-12}><path d="M0 26V-20" stroke="#5a7d35" strokeWidth="4.500" strokeLinecap="round"/><path d={LEAF} transform="translate(0 20) rotate(52) scale(.9)" fill="#5aa35b"/><path d={LEAF} transform="translate(0 24) rotate(-54) scale(.8)" fill="#3c8a45"/>{seeds.map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="5.600" fill={x ? '#a3391f' : '#c65a2e'}/>)}</End>
  </>,
};
