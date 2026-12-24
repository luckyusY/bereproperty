import React from 'react';
import { End, HatAt, LEAF, Round } from '../parts.jsx';

export default {
  hat: <HatAt><path d="M-25-4C-28-30-16-38 0-38S28-30 25-4Z" fill="#edc878"/><path d="M-22-24Q0-18 22-24M-25-31Q0-26 17-33" fill="none" stroke="#d3a34c" strokeWidth="2.500"/><path d="M-26-13Q0-6 26-13L25-3H-25Z" fill="#8a2f1c"/><ellipse cy="0" rx="47" ry="9" fill="#e3b65c"/><path d="M-40 1Q0 10 40 1" fill="none" stroke="#c9973f" strokeWidth="2.500"/></HatAt>,
  name: <>
    <clipPath id="logo-soil"><circle r="30"/></clipPath>
    <Round fill="#d5edc4"><g clipPath="url(#logo-soil)"><path d="M-32 11Q0 0 32 11V32H-32Z" fill="#7a4e2d"/></g><g className="brand-rise"><path d="M0 10V-9" stroke="#3c8a45" strokeWidth="4.500" strokeLinecap="round"/><path d={LEAF} transform="translate(0 -5) rotate(-54) scale(.72)" fill="#6bb04a"/><path d={LEAF} transform="translate(0 -7) rotate(50) scale(.8)" fill="#3c8a45"/></g></Round>
    <End x={660} y={-18} r={22}><rect x="-3" y="-34" width="6" height="62" rx="3" fill="#a9713c"/><path d="M-3-34H24Q28-22 20-12L3-24Z" fill="#54646c"/></End>
  </>,
};
