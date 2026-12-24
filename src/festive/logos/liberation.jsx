import React from 'react';
import { Bunting, End, LEAF, Rays, Round, RWANDA, RwandaFlag } from '../parts.jsx';

export default {
  hat: <RwandaFlag/>,
  name: <>
    <Bunting colours={[RWANDA[2], RWANDA[1], RWANDA[0]]}/>
    <clipPath id="logo-hills"><circle r="30"/></clipPath>
    <Round fill="#bfe6f7"><g clipPath="url(#logo-hills)"><g transform="translate(0 2)" className="brand-rise"><circle r="12" fill="#f7c600"/><Rays count={12} from={16} to={24} colour="#f7c600" width={4}/></g><path d="M-32 12Q-14-8 4 8T32 4V32H-32Z" fill="#5aa35b"/><path d="M-32 22Q-8 4 12 18T32 18V32H-32Z" fill="#20603d"/></g></Round>
    <End y={-10}><path d="M-10 22Q-6 0 8-22" fill="none" stroke="#20603d" strokeWidth="4" strokeLinecap="round"/>{[[-9, 14, -70], [-7, 14, 40], [-3, 0, -60], [-1, 0, 52], [4, -13, -48], [6, -13, 62]].map(([x, y, r]) => <path key={x} d={LEAF} transform={`translate(${x} ${y}) rotate(${r}) scale(.55)`} fill="#3c8a45"/>)}</End>
  </>,
};
