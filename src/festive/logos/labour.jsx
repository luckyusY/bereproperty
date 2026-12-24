import React from 'react';
import { Bunting, End, HatAt, Round } from '../parts.jsx';

export default {
  hat: <HatAt><path d="M-33 0C-33-26-17-38 0-38S33-26 33 0Z" fill="#f2b02e"/><path d="M33 0C33-20 24-32 10-37 20-27 22-12 21 0Z" fill="#d9921a"/><rect x="-7.500" y="-42" width="15" height="42" rx="6" fill="#ffd25e"/><rect x="-43" y="-5" width="86" height="11" rx="5.500" fill="#f2b02e"/><path d="M-37 2.500H37" stroke="#d9921a" strokeWidth="3" strokeLinecap="round"/></HatAt>,
  name: <>
    <Bunting colours={['#f2b02e', '#17231b']}/>
    <Round fill="#54646c" className="brand-turn">{[0, 45, 90, 135, 180, 225, 270, 315].map(angle => <rect key={angle} transform={`rotate(${angle})`} x="-7.500" y="-38" width="15" height="14" rx="3" fill="#54646c"/>)}<circle r="21" fill="#7d8e96"/><path d="M12 0L6 10.400H-6L-12 0-6-10.400H6Z" fill="#f2b02e"/></Round>
    <End y={-14} r={24}><rect x="-3.500" y="-14" width="7" height="40" rx="3" fill="#a9713c"/><path d="M-19-22H11Q19-22 21-13H-19Z" fill="#54646c"/></End>
  </>,
};
