import React from 'react';
import { At, End, Hang, LEAF, Round, Wire } from '../parts.jsx';

export default {
  hat: <At x={50} y={6}><circle cx="-29" cy="-15" r="6" fill="#3a4148"/><circle cx="29" cy="-15" r="6" fill="#3a4148"/><path d="M-30 0C-33-24-20-46 0-46S33-24 30 0Z" fill="#2b3036"/><path d="M-21 0C-24-10-20-24-11-24-6-24-4-21 0-21S6-24 11-24C20-24 24-10 21 0Z" fill="#59626b"/><path d="M-17-22Q-10-26-4-22M17-22Q10-26 4-22" stroke="#1b1f23" strokeWidth="4" fill="none" strokeLinecap="round"/><circle cx="-9" cy="-15" r="3.400" fill="#1b1f23"/><circle cx="9" cy="-15" r="3.400" fill="#1b1f23"/><circle cx="-8" cy="-16" r="1.200" fill="#fff"/><circle cx="10" cy="-16" r="1.200" fill="#fff"/><path d="M-3.500-9.500H3.500" stroke="#1b1f23" strokeWidth="3" strokeLinecap="round"/><path d="M-9-5.500Q0 2.500 9-5.500" stroke="#1b1f23" strokeWidth="3" fill="none" strokeLinecap="round"/>{[-46, -38.500, -31, 24, 31.500, 39].map(x => <rect key={x} x={x} y="-7" width="7" height="15" rx="3.500" fill="#3a4148"/>)}</At>,
  name: <>
    <Wire colour="#5a7d35"/><Hang>{index => <path d="M0 0C-6 8-5 20 0 30 5 20 6 8 0 0Z" transform={`rotate(${index % 2 ? 18 : -18})`} fill={index % 2 ? '#6bb04a' : '#3c8a45'}/>}</Hang>
    <Round fill="#4f8a2f"><circle r="23" fill="#8fc25a"/><circle r="16" fill="#e3efc4"/><circle r="8" fill="#c9dd9a"/></Round>
    <End y={-14}><rect x="-6" y="-30" width="12" height="18" rx="3" fill="#6bb04a"/><rect x="-6" y="-11" width="12" height="18" rx="3" fill="#5a9e3e"/><rect x="-6" y="8" width="12" height="18" rx="3" fill="#6bb04a"/><path d={LEAF} transform="translate(5 -10) rotate(62) scale(.95)" fill="#3c8a45"/><path d={LEAF} transform="translate(-5 8) rotate(-60) scale(.8)" fill="#3c8a45"/></End>
  </>,
};
