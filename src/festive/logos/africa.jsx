import React from 'react';
import { Africa, Bunting, End, HatAt, Round } from '../parts.jsx';

export default {
  hat: <HatAt><path d="M-33 0C-34-28-22-36 0-36S34-28 33 0Z" fill="#17231b"/><path d="M-30-20Q0-30 30-20" fill="none" stroke="#1b7043" strokeWidth="4.500"/><path d="M-36-11H36V5Q0 11-36 5Z" fill="#f2b02e"/><path d="M-36 2L-27-7-18 3-9-6 0 4 9-6 18 3 27-7 36 2" fill="none" stroke="#cf3a26" strokeWidth="4.500" strokeLinejoin="round"/></HatAt>,
  name: <>
    <Bunting colours={['#cf3a26', '#f2b02e', '#1b7043', '#17231b']}/>
    <Round fill="#f2b02e" r={31}><Africa fill="#1b5a38"/></Round>
    <End y={-14}><path d="M-17-15C-17-1-6 0-6 6L-10 23H10L6 6C6 0 17-1 17-15Z" fill="#a9612c"/><ellipse cy="-16" rx="18" ry="6" fill="#f3e6cd"/><path d="M-16-9L-9 0-4-9 0 1 4-9 9 0 16-9" fill="none" stroke="#f3e6cd" strokeWidth="2.500"/></End>
  </>,
};
