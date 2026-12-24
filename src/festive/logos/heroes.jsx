import React from 'react';
import { Bunting, End, RWANDA, Round, RwandaFlag, Star } from '../parts.jsx';

export default {
  hat: <RwandaFlag/>,
  name: <>
    <Bunting colours={RWANDA}/>
    <path d="M334-8L322 26 336 20 344 32 352 0ZM370-8L382 26 368 20 360 32 352 0Z" fill="#00a1de"/>
    <Round fill="#d9962e"><circle r="23.500" fill="#f7cf5a"/><Star r={18} fill="#8a2f1c"/></Round>
    <End><Star r={17}/></End>
  </>,
};
