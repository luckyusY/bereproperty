import React from 'react';
import { DARK, DROP, GLOW } from '../Lights.jsx';
import { HANGING, WIRE } from './measure.js';

const bulbs = HANGING.map(([x, y, turn], index) => ({ index, at: `translate(${x} ${y}) rotate(${turn})` }));
export default {
  hat: <g transform="translate(35 5) rotate(-13)">
    <path d="M34-5C33-31 15-51-9-49-32-47-47-29-50-5L-39-3C-37-13-33-19-27-21-31-15-33-10-33-5Z" fill="#cf3a26"/>
    <path d="M34-5C33-24 25-38 12-45 20-30 20-16 17-5ZM-27-21C-22-28-14-32-5-33-13-29-20-24-24-17Z" fill="#a32818"/>
    <circle cx="-45" cy="3" r="11.5" fill="#fff" stroke="#c6d2d4" strokeWidth="2.5"/>
    <rect x="-40" y="-9" width="80" height="21" rx="10.5" fill="#fff" stroke="#c6d2d4" strokeWidth="2.5"/>
    <path d="M-27 6Q-20 9-13 6M3 6Q10 9 17 6" fill="none" stroke="#c6d2d4" strokeWidth="2.5" strokeLinecap="round"/>
  </g>,
  name: <>
    <path className="brand-wire" d={WIRE}/>
    {bulbs.map(({ index, at }) => <g key={index} transform={at}><rect x="-5" y="-2" width="10" height="7" rx="2" fill="#3f5a4b"/><path transform="translate(0 3) scale(1.12)" d={DROP} fill={DARK[index % 4]}/></g>)}
    {GLOW.map((colour, group) => <g key={colour} className={`lights-${group}`}><radialGradient id={`logo-glow-${group}`}><stop offset="0" stopColor={colour} stopOpacity=".85"/><stop offset=".5" stopColor={colour} stopOpacity=".34"/><stop offset="1" stopColor={colour} stopOpacity="0"/></radialGradient>{bulbs.filter(({ index }) => index % 4 === group).map(({ index, at }) => <g key={index} transform={at}><circle cy="14" r="30" fill={`url(#logo-glow-${group})`}/><path transform="translate(0 3) scale(1.12)" d={DROP} fill={colour}/></g>)}</g>)}
    <circle cx="352" cy="-27" r="29.5" fill="#cf3a26"/><path d="M329-9A29.5 29.5 0 0 0 381.5-27 34 34 0 0 1 329-9Z" fill="#a32818"/>
    <circle cx="352" cy="-27" r="12.5" fill="#ffd98f"/><path d="M332-33Q335-45 346-48" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round"/>
    <rect x="344" y="-63" width="16" height="9" rx="2.5" fill="#d9962e"/><circle cx="352" cy="-68" r="5.5" fill="none" stroke="#d9962e" strokeWidth="3.5"/>
    <path className="brand-star" d="M653-30l6.2 13.6 14.8 1.8-11 10.2 2.9 14.600L653 2.9 640.1 10.2 643-4.4 632-14.600l14.8-1.800Z" fill="#eda52f"/>
  </>,
};
