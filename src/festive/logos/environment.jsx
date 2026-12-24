import React from 'react';
import { Africa, At, End, Hang, LEAF, Round, Wire } from '../parts.jsx';

export default {
  hat: <><path d="M50 8C50-6 47-14 50-24" fill="none" stroke="#3c8a45" strokeWidth="5" strokeLinecap="round"/><path d={LEAF} transform="translate(49 -20) rotate(-56) scale(1.35)" fill="#6bb04a"/><path d={LEAF} transform="translate(50 -22) rotate(50) scale(1.5)" fill="#3c8a45"/><path d="M26 7Q50-7 74 7Z" fill="#7a4e2d"/></>,
  name: <>
    <Wire colour="#3c8a45"/><Hang>{index => <path d={LEAF} transform={`rotate(${index % 2 ? 150 : 210}) scale(.82)`} fill={index % 2 ? '#6bb04a' : '#3c8a45'}/>}</Hang>
    <Round fill="#2b8fc9" r={31}><Africa fill="#6bb04a" s={0.58}/><path d="M-22-14Q-14-24-4-24" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".7"/></Round>
    <End y={-12}><At><path d="M0-26C10-10 17-4 17 6A17 17 0 0 1-17 6C-17-4-10-10 0-26Z" fill="#2b8fc9"/><path d="M-9 7Q-8 14-1 15" fill="none" stroke="#fff" strokeWidth="3.500" strokeLinecap="round"/></At></End>
  </>,
};
