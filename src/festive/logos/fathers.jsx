import React from 'react';
import { End, Hang, HatAt, Round, Wire } from '../parts.jsx';

const TIE = 'M-5 0H5L3.500 7 8.500 25 0 33-8.500 25-3.500 7Z';
export default {
  hat: <HatAt><path d="M-24-6C-29-30-20-40-10-37-4-35 4-35 10-37 20-40 29-30 24-6Z" fill="#6b5442"/><path d="M-25-14Q0-8 25-14L24-3H-24Z" fill="#17231b"/><ellipse cy="-1" rx="45" ry="8.500" fill="#7d644f"/></HatAt>,
  name: <>
    <Wire/><Hang>{index => <path d={TIE} transform="scale(.86)" fill={['#254f9c', '#8a2f1c', '#1b7043'][index % 3]}/>}</Hang>
    <Round fill="#f0b45c"><g fill="#fff8ea" stroke="#17231b" strokeWidth="3.500"><circle cx="-11.500" cy="-7" r="8.500"/><circle cx="11.500" cy="-7" r="8.500"/></g><path d="M-3-8Q0-10 3-8" stroke="#17231b" strokeWidth="3" fill="none"/><path d="M0 9C-5 4-12 6-14 12-16 16-21 15-22 12-21 21-6 23 0 14 6 23 21 21 22 12 21 15 16 16 14 12 12 6 5 4 0 9Z" fill="#17231b"/></Round>
    <End y={-12}><path d="M12-8H18Q24-8 24 0T18 9H12" fill="none" stroke="#254f9c" strokeWidth="5"/><path d="M-15-16H14V9Q14 17 6 17H-7Q-15 17-15 9Z" fill="#254f9c"/><path d="M-6-22Q-9-26-6-30M4-22Q1-26 4-30" fill="none" stroke="#9aa9a0" strokeWidth="3" strokeLinecap="round"/></End>
  </>,
};
