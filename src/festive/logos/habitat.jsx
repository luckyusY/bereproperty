import React from 'react';
import { At, End, Round } from '../parts.jsx';

const House = ({ wall, roof }) => <><path d="M-15-2H15V20H-15Z" fill={wall}/><path d="M-20 0L0-18 20 0Z" fill={roof}/><path d="M-4 8H4V20H-4Z" fill="#17231b"/><path d="M7 4H12V9H7ZM-12 4H-7V9H-12Z" fill="#ffe08a"/></>;
export default {
  hat: <><path d="M40.500 36H56.500V47.500H40.500Z" fill="#ffe08a"/><path d="M48.500 36V47.500" stroke="#14251b" strokeWidth="2"/><path d="M39.500 73V65.500A9.500 9.500 0 0 1 58.500 65.500V73Z" fill="#ffe08a"/><path d="M61 33V13H71V41Z" fill="#cf6a3a"/><path d="M58.500 10H73.500V16H58.500Z" fill="#a8482a"/><g fill="#c9d3cc"><circle className="brand-puff" cx="69" cy="0" r="6"/><circle className="brand-puff" cx="77" cy="-13" r="8.500"/><circle className="brand-puff" cx="89" cy="-27" r="11"/></g></>,
  name: <>
    <Round fill="#a8482a"><circle r="23.500" fill="#ffd98f"/><path d="M0-24V24M-24 0H24" stroke="#a8482a" strokeWidth="5"/><path d="M-15-9L-9-15" stroke="#fff" strokeWidth="4" strokeLinecap="round"/></Round>
    <End x={663} y={-20}><House wall="#f3e6cd" roof="#cf3a26"/></End><At x={704} y={-15} s={0.75}><g className="brand-star"><House wall="#dbeaf1" roof="#1f7a72"/></g></At>
  </>,
};
