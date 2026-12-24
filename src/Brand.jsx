import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { season } from './season.js';

// The logo: a B that is also a house, with its window and its door. The app icons in public/icons are made from this same drawing.
export const Mark = () => <svg className="brand-mark" viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" fillRule="evenodd" d="M22 42.5C22 41 22.6 39.6 23.7 38.500L45.3 16.500C47.1 14.7 49.9 14.7 51.7 16.500L70.5 35.600C74.3 39.5 73.6 44.8 69.2 48.7 75.6 52.2 79.5 58.7 79.5 66.5 79.5 77.8 71 85 59 85H28.500C24.9 85 22 82.1 22 78.500ZM40.5 37.500V46A1.5 1.5 0 0 0 42 47.500H55A1.5 1.5 0 0 0 56.5 46V37.500A1.5 1.5 0 0 0 55 36H42A1.5 1.5 0 0 0 40.5 37.500ZM39.5 73H58.500V65.500A9.5 9.5 0 0 0 39.5 65.500Z"/></svg>;

// The holiday drawings are measured on the real letters: 100 units are one letter height (1em), and y = 0 is the line the letters stand on.
// They only decorate, so screen readers still hear "BereProperty".
const WIRE = 'M34 -88Q143 -72 253 -88T468 -82Q540 -78 606 -92';
const HANGING = [[72, -83.4, 8], [108, -81, 4], [143, -80, 0], [179, -80.8, -4], [215, -83.6, -8], [291, -92, 0], [327, -93.4, 0], [400, -90, 5], [437, -86, 6], [475, -82, 4], [512, -81.6, -2], [549, -83.6, -8], [585, -88, -12]];
const LIGHTS = ['#e0452f', '#f2a93b', '#2f9e5b', '#3a8fd0'];
const FLAGS = ['#e2573f', '#f2a93b', '#1f9490', '#7b5bb5'];
const RAYS = Array.from({ length: 10 }, (_, index) => index * 36);

const NAME_ART = {
  christmas: <>
    <path className="brand-wire" d={WIRE}/>
    {HANGING.map(([x, y, turn], index) => <g key={x} transform={`translate(${x} ${y}) rotate(${turn})`}>
      <rect x="-4" y="-2" width="8" height="7" rx="2" fill="#3f5a4b"/>
      <path className="brand-light-bulb" style={{ '--turn': index }} d="M-7.5 9Q-7.5 3 0 3T7.5 9Q7.5 18 0 25Q-7.5 18-7.5 9Z" fill={LIGHTS[index % 4]}/>
    </g>)}
    <circle cx="352" cy="-27" r="29.5" fill="#cf3a26"/><path d="M329-9A29.5 29.5 0 0 0 381.5-27 34 34 0 0 1 329-9Z" fill="#a32818"/>
    <circle cx="352" cy="-27" r="12.5" fill="#ffd98f"/><path d="M332-33Q335-45 346-48" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round"/>
    <rect x="344" y="-63" width="16" height="9" rx="2.5" fill="#d9962e"/><circle cx="352" cy="-68" r="5.5" fill="none" stroke="#d9962e" strokeWidth="3.5"/>
    <path className="brand-star" d="M653-30l6.2 13.6 14.8 1.8-11 10.2 2.9 14.600L653 2.9 640.1 10.2 643-4.4 632-14.600l14.8-1.800Z" fill="#eda52f"/>
  </>,
  newyear: <>
    <path className="brand-wire" d={WIRE}/>
    {HANGING.map(([x, y, turn], index) => <path key={x} className="brand-flag" style={{ '--turn': index }} transform={`translate(${x} ${y}) rotate(${turn})`} d="M-12.5 0H12.500L0 25Z" fill={FLAGS[index % 4]}/>)}
    <circle cx="352" cy="-27" r="30" fill="#e79a2c"/><circle cx="352" cy="-27" r="22" fill="#fffaf0"/>
    <path d="M352-27V-39" stroke="#17231b" strokeWidth="6" strokeLinecap="round"/><path className="brand-minute" d="M352-27V-44" stroke="#cf3a26" strokeWidth="4.5" strokeLinecap="round"/><circle cx="352" cy="-27" r="4" fill="#17231b"/>
    <g className="brand-burst">{RAYS.map((angle, index) => <path key={angle} transform={`translate(672 -68) rotate(${angle})`} d={index % 2 ? 'M0-11V-20' : 'M0-11V-29'} stroke={FLAGS[index % 3]} strokeWidth="5.5" strokeLinecap="round"/>)}</g>
  </>,
};

const HATS = {
  christmas: <g transform="translate(35 5) rotate(-13)">
    <path d="M34-5C33-31 15-51-9-49-32-47-47-29-50-5L-39-3C-37-13-33-19-27-21-31-15-33-10-33-5Z" fill="#cf3a26"/>
    <path d="M34-5C33-24 25-38 12-45 20-30 20-16 17-5ZM-27-21C-22-28-14-32-5-33-13-29-20-24-24-17Z" fill="#a32818"/>
    <circle cx="-45" cy="3" r="11.5" fill="#fff" stroke="#c6d2d4" strokeWidth="2.5"/>
    <rect x="-40" y="-9" width="80" height="21" rx="10.5" fill="#fff" stroke="#c6d2d4" strokeWidth="2.5"/>
    <path d="M-27 6Q-20 9-13 6M3 6Q10 9 17 6" fill="none" stroke="#c6d2d4" strokeWidth="2.5" strokeLinecap="round"/>
  </g>,
  newyear: <g transform="translate(32 7) rotate(-17) scale(.84)">
    <path d="M-27 0L0-56 27 0Q0 11-27 0Z" fill="#1f9490"/>
    <path d="M-19.3-16L-12.5-30Q0-24 12.5-30L19.3-16Q0-8-19.3-16Z" fill="#ffe3ab"/>
    <path d="M27 0L0-56 8 5.300Q19 4 27 0Z" fill="#0c5a58" opacity=".28"/>
    <path d="M-27 0Q0 11 27 0" fill="none" stroke="#e2573f" strokeWidth="7" strokeLinecap="round"/>
    <path d="M0-57V-70M0-57L-11-66M0-57L11-66M0-57L-14-56M0-57L14-56" stroke="#f2a93b" strokeWidth="6" strokeLinecap="round"/><circle cy="-57" r="6" fill="#e2573f"/>
  </g>,
};

export default function Brand({ footer = false }) {
  const [now] = useState(() => season());
  return <Link to="/" className={`brand ${footer ? 'brand-light' : ''}`} data-season={now || undefined}>
    <span className="brand-symbol"><Mark/>{now && <svg className="brand-art brand-hat" viewBox="0 0 100 100" aria-hidden="true">{HATS[now]}</svg>}</span>
    <span className="brand-name">Bere<span>Property</span>{now && <svg className="brand-art" viewBox="0 -106.6 637.2 136.6" preserveAspectRatio="none" aria-hidden="true">{NAME_ART[now]}</svg>}</span>
  </Link>;
}
