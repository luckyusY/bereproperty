import React from 'react';
import { At, End, Hang, Heart, Round, Wire } from '../parts.jsx';

export default {
  hat: <><path d="M52 6C54-6 66-8 64-20M44 6C42-2 34-4 34-12" fill="none" stroke="#8a2f1c" strokeWidth="3" strokeLinecap="round"/><At x={65} y={-30} r={12}><Heart s={1.35}/><path d="M-11-9Q-8-15-3-13" stroke="#fff" strokeWidth="3.500" fill="none" strokeLinecap="round"/></At><At x={31} y={-19} r={-14}><Heart s={0.9} fill="#f08a9b"/></At></>,
  name: <>
    <Wire/><Hang>{index => <Heart y={12} s={0.72} fill={['#d93a4c', '#f08a9b', '#8a2f1c'][index % 3]}/>}</Hang>
    <Round fill="#d93a4c" className="brand-beat"><Heart s={1.2} fill="#fff" y={2}/></Round>
    <End y={-14} r={14}><Heart s={1.15}/></End>
  </>,
};
