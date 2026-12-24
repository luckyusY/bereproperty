import React from 'react';
import { At, Bunting, End, Round } from '../parts.jsx';

const seams = [0, 72, 144, 216, 288];
export default {
  hat: <At x={50} y={5}><path d="M-17-41C-32-41-30-20-12-19M17-41C32-41 30-20 12-19" fill="none" stroke="#d9962e" strokeWidth="5"/><path d="M-18-45H18C18-23 11-15 5-12V-4H14V3H-14V-4H-5V-12C-11-15-18-23-18-45Z" fill="#f2b02e"/><path d="M-11-39Q-10-27-5-22" fill="none" stroke="#fff4d6" strokeWidth="4" strokeLinecap="round"/></At>,
  name: <>
    <Bunting colours={['#1b7043', '#f2b02e', '#cf3a26', '#17231b']}/>
    <Round fill="#17231b" r={31} className="brand-ball"><circle r="28" fill="#fff"/><path d="M0-10.500L10-3.300 6.200 8.500H-6.200L-10-3.300Z" fill="#17231b"/>{seams.map(angle => <g key={angle} transform={`rotate(${angle})`}><path d="M0-10V-19" stroke="#17231b" strokeWidth="3"/><path d="M-8-27L-7-20 0-17 7-20 8-27Q0-29.500-8-27Z" fill="#17231b"/></g>)}</Round>
    <End y={-14}><path d="M-8 24V-24" stroke="#54646c" strokeWidth="4.500" strokeLinecap="round"/><path d="M-8-24L20-14-8-4Z" fill="#cf3a26"/><path d="M-22 24Q-8 14 8 24Z" fill="#3c8a45"/></End>
  </>,
};
