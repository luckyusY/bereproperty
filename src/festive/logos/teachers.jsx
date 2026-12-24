import React from 'react';
import { At, End, Hang, LEAF, Round, Wire } from '../parts.jsx';

const CARDS = ['A', 'B', 'C', '1', '2', '3', '+', 'a', 'b', 'c', '4', '5', '6'], INKS = ['#8a2f1c', '#254f9c', '#1b7043'];
export default {
  hat: <At x={42} y={6} r={-8}><path d="M-25-16V-2C-15 7 15 7 25-2V-16L0-7Z" fill="#1b3468"/><path d="M0-41L47-25 0-9-47-25Z" fill="#254f9c"/><path d="M0-25L37-21V-4" fill="none" stroke="#f2b02e" strokeWidth="3.500" strokeLinejoin="round"/><path d="M33-5H41L43 9H31Z" fill="#f2b02e"/></At>,
  name: <>
    <Wire/><Hang>{index => <><rect x="-11" y="-1" width="22" height="26" rx="3" fill="#fffdf8" stroke={INKS[index % 3]} strokeWidth="2.200"/><text y="18.500" textAnchor="middle" fontSize="19" fontWeight="800" fontFamily="Manrope" fill={INKS[index % 3]}>{CARDS[index]}</text></>}</Hang>
    <Round fill="#cf3a26"><path d="M-30-6C-28-34-8-34 0-27 8-34 28-34 30-6 31 16 12 36 0 30-12 36-31 16-30-6Z" fill="#cf3a26"/><path d="M0-26Q-1-36 5-42" stroke="#6b4a2e" strokeWidth="4.500" fill="none" strokeLinecap="round"/><path d={LEAF} transform="translate(3 -33) rotate(64) scale(.8)" fill="#3c8a45"/><path d="M-20-6Q-20-18-11-21" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".85"/></Round>
    <End y={-14} r={28}><path d="M-7-30H7V12H-7Z" fill="#f2b02e"/><path d="M-7 12H7L0 27Z" fill="#f3e6cd"/><path d="M-2.500 21.500H2.500L0 27Z" fill="#17231b"/><path d="M-7-30H7V-36Q7-39 4-39H-4Q-7-39-7-36Z" fill="#e2708a"/><path d="M0-30V12" stroke="#d9921a" strokeWidth="3"/></End>
  </>,
};
