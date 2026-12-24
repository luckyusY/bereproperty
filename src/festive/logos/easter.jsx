import React from 'react';
import { At, End, Hang, Wire } from '../parts.jsx';

const Ear = ({ x, r }) => <At x={x} y={8} r={r}><ellipse cy="-24" rx="12" ry="27" fill="#fff" stroke="#c9d0ca" strokeWidth="2.500"/><ellipse cy="-20" rx="5.500" ry="18" fill="#f5a9b5"/></At>;
const dyes = [['#f2a93b', '#fff'], ['#6db7e0', '#fff'], ['#e2708a', '#ffe08a'], ['#5aa35b', '#fff']];
export default {
  hat: <><Ear x={35} r={-12}/><Ear x={63} r={11}/><path d="M12 6Q18-1 25 5 32-3 40 5 48-2 56 5 64-2 71 5 80-1 87 6Z" fill="#fff" stroke="#c9d0ca" strokeWidth="2"/></>,
  name: <>
    <Wire/><Hang>{index => <><ellipse cy="13" rx="9.500" ry="13" fill={dyes[index % 4][0]}/><path d="M-9 13L-4.500 9 0 13 4.500 9 9 13" fill="none" stroke={dyes[index % 4][1]} strokeWidth="3"/></>}</Hang>
    <At x={352} y={-29}><g className="brand-beat"><ellipse rx="31" ry="35" fill="#8a4fb0"/><path d="M-30-8L-20-17-10-8 0-17 10-8 20-17 30-8 30.500 2 20-6 10 2 0-6-10 2-20-6-30.500 2Z" fill="#ffd25e"/><g fill="#fff"><circle cx="-14" cy="17" r="4.500"/><circle cy="19" r="4.500"/><circle cx="14" cy="17" r="4.500"/><circle cx="-8" cy="-25" r="3.500"/><circle cx="8" cy="-25" r="3.500"/></g></g></At>
    <End y={-14}><path d="M-6 16V22M6 16V22" stroke="#e2873f" strokeWidth="3.500" strokeLinecap="round"/><circle r="17" fill="#ffd25e"/><path d="M-17 1Q-9 9-3 1" fill="#f2b02e"/><circle cx="6" cy="-5" r="2.800" fill="#17231b"/><path d="M15-3L25 1 15 5Z" fill="#e2873f"/></End>
  </>,
};
