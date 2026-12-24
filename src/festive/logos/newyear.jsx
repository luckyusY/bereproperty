import React from 'react';
import { Burst } from '../parts.jsx';
import { HANGING, WIRE } from './measure.js';

const FLAGS = ['#e2573f', '#f2a93b', '#1f9490', '#7b5bb5'];
export default {
  hat: <g transform="translate(32 7) rotate(-17) scale(.84)">
    <path d="M-27 0L0-56 27 0Q0 11-27 0Z" fill="#1f9490"/>
    <path d="M-19.3-16L-12.5-30Q0-24 12.5-30L19.3-16Q0-8-19.3-16Z" fill="#ffe3ab"/>
    <path d="M27 0L0-56 8 5.300Q19 4 27 0Z" fill="#0c5a58" opacity=".28"/>
    <path d="M-27 0Q0 11 27 0" fill="none" stroke="#e2573f" strokeWidth="7" strokeLinecap="round"/>
    <path d="M0-57V-70M0-57L-11-66M0-57L11-66M0-57L-14-56M0-57L14-56" stroke="#f2a93b" strokeWidth="6" strokeLinecap="round"/><circle cy="-57" r="6" fill="#e2573f"/>
  </g>,
  name: <>
    <path className="brand-wire" d={WIRE}/>
    {HANGING.map(([x, y, turn], index) => <path key={x} className="brand-flag" style={{ '--turn': index }} transform={`translate(${x} ${y}) rotate(${turn})`} d="M-12.5 0H12.500L0 25Z" fill={FLAGS[index % 4]}/>)}
    <circle cx="352" cy="-27" r="30" fill="#e79a2c"/><circle cx="352" cy="-27" r="22" fill="#fffaf0"/>
    <path d="M352-27V-39" stroke="#17231b" strokeWidth="6" strokeLinecap="round"/><path className="brand-minute" d="M352-27V-44" stroke="#cf3a26" strokeWidth="4.500" strokeLinecap="round"/><circle cx="352" cy="-27" r="4" fill="#17231b"/>
    <Burst x="668" y="-66" size="1" wait="0s" colours={['#e2573f', '#f2a93b']}/>
    <Burst x="654" y="-14" size=".72" wait="2.100s" colours={['#1f9490', '#f2a93b']}/>
  </>,
};
