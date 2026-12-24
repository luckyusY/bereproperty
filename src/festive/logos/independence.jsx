import React from 'react';
import { Bunting, Burst, Rays, Round, RWANDA, RwandaFlag } from '../parts.jsx';

export default {
  hat: <RwandaFlag/>,
  name: <>
    <Bunting colours={RWANDA}/>
    <Round fill="#f7c600" className="brand-turn"><Rays count={24} from={33} to={39} colour="#f0a800" width={3.6}/><circle r="22" fill="#ffdf4d"/></Round>
    <Burst x="668" y="-66" size="1" wait="0s" colours={['#00a1de', '#f0b400']}/><Burst x="654" y="-14" size=".72" wait="2.100s" colours={['#20603d', '#f0b400']}/>
  </>,
};
