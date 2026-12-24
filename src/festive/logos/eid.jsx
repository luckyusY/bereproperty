import React from 'react';
import { At, End, Hang, Round, Star, Wire } from '../parts.jsx';

const MOON = 'M7-21A22 22 0 1 0 19 11 18 18 0 1 1 7-21Z';
const Lantern = ({ glass }) => <><path d="M0-2V4" stroke="#8a6a3f" strokeWidth="2.500"/><path d="M-6 9L0 2 6 9 9.500 13V23L5 29H-5L-9.500 23V13Z" fill={glass}/><path d="M-4.500 13H4.500V23.500H-4.500Z" fill="#ffe3a0"/></>;
export default {
  hat: <At x={48} y={-17}><path d={MOON} fill="#e0a02a"/><At x={11} y={-5}><Star r={8.5} fill="#e0a02a"/></At></At>,
  name: <>
    <Wire/><Hang>{index => index % 2 ? <At y={11}><Star r={9}/></At> : <Lantern glass={['#0f7a6d', '#8a2f1c', '#254f9c'][index / 2 % 3]}/>}</Hang>
    <Round fill="#123a5e"><At s={0.95} x={-2}><path d={MOON} fill="#ffd98f"/><At x={10} y={-3}><Star r={7.5} fill="#fff"/></At></At></Round>
    <End><Star r={17} points={8} inner={0.72}/><circle r="6" fill="#fff4d6"/></End>
  </>,
};
