import React from 'react';
import { HANGING, O, WIRE } from './logos/measure.js';

// Pieces the event logos share. On the name: 100 units are one letter height. On the mark: a box of 100 by 100, with its top edge at 0.
export const RWANDA = ['#00a1de', '#fad201', '#20603d'];
export const At = ({ x = 0, y = 0, s = 1, r = 0, children }) => <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>{children}</g>;
export const HatAt = ({ children }) => <At x={35} y={5} r={-13}>{children}</At>;
export const Hang = ({ children }) => HANGING.map(([x, y, turn], index) => <At key={x} x={x} y={y} r={turn}><g className="brand-flag" style={{ '--turn': index }}>{children(index)}</g></At>);
export const Wire = ({ colour }) => <path className="brand-wire" d={WIRE} style={colour && { stroke: colour }}/>;
export const Bunting = ({ colours }) => <><Wire/><Hang>{index => <path d="M-12.5 0H12.500L0 25Z" fill={colours[index % colours.length]}/>}</Hang></>;
// The letter "o" becomes something round. It always covers the whole letter.
export const Round = ({ fill, r = 30, children, className }) => <g transform={`translate(${O[0]} ${O[1]})`}><g className={className}><circle r={r} fill={fill}/>{children}</g></g>;
export const End = ({ x = 657, y = -12, s = 1, r = 0, children }) => <At x={x} y={y} r={r} s={s}><g className="brand-star">{children}</g></At>;

const ring = (count, radius, turn = -90) => Array.from({ length: count }, (_, index) => { const angle = (turn + index * 360 / count) * Math.PI / 180; return [radius * Math.cos(angle), radius * Math.sin(angle)].map(value => value.toFixed(1)); });
export const starPath = (points, outer, inner) => { const out = ring(points, outer), into = ring(points, inner, -90 + 180 / points); return `M${out.map((point, index) => `${point.join(' ')}L${into[index].join(' ')}`).join('L')}Z`; };
export const Star = ({ r = 14, fill = '#eda52f', points = 5, inner = 0.45 }) => <path d={starPath(points, r, r * inner)} fill={fill} strokeLinejoin="round"/>;
export const HEART = 'M0 13C-20 1-19-15-8-15-3-15 0-11 0-8 0-11 3-15 8-15 19-15 20 1 0 13Z';
export const Heart = ({ s = 1, fill = '#d93a4c', y = 0, x = 0 }) => <path d={HEART} transform={`translate(${x} ${y}) scale(${s})`} fill={fill}/>;
export const Flower = ({ s = 1, fill = '#e25b7a', heart = '#ffd98f', petals = 6 }) => <g transform={`scale(${s})`}>{ring(petals, 8.5).map(([x, y]) => <circle key={x + y} cx={x} cy={y} r="6.6" fill={fill}/>)}<circle r="5.6" fill={heart}/></g>;
export const LEAF = 'M0 0C-9-7-9-20 0-29 9-20 9-7 0 0Z';
export const Tulip = ({ fill, stem = 30 }) => <><path d={`M0 6V${stem}`} stroke="#3c8a45" strokeWidth="4" strokeLinecap="round"/><path d={LEAF} transform={`translate(0 ${stem - 2}) rotate(38) scale(.7)`} fill="#3c8a45"/><path d="M-11-13C-13 3-6 8 0 8S13 3 11-13L5-5 0-16-5-5Z" fill={fill}/></>;
export const Rays = ({ count, from, to, colour, width }) => Array.from({ length: count }, (_, index) => <path key={index} transform={`rotate(${index * 360 / count})`} d={`M0-${from}V-${to}`} stroke={colour} strokeWidth={width} strokeLinecap="round"/>);
export const Burst = ({ x, y, size, wait, colours }) => <At x={x} y={y} s={size}><g className="brand-burst" style={{ '--wait': wait }}>{Array.from({ length: 12 }, (_, index) => <path key={index} transform={`rotate(${index * 30})`} d={index % 2 ? 'M0-10V-19' : 'M0-10V-29'} stroke={colours[index % 2]} strokeWidth="5.500" strokeLinecap="round"/>)}</g></At>;

// The flag of Rwanda on a pole that stands on the mark.
const band = (y, h) => `M0 ${y}Q12 ${y - 5} 24 ${y}T48 ${y}V${y + h}Q36 ${y + h + 5} 24 ${y + h}T0 ${y + h}Z`;
export const RwandaFlag = () => <At x={42} y={6}><path d="M0 0V-49" stroke="#8a6a3f" strokeWidth="4.500" strokeLinecap="round"/><At x={1} y={-48}><path d={band(0, 17)} fill={RWANDA[0]}/><path d={band(16, 9)} fill={RWANDA[1]}/><path d={band(24, 9)} fill={RWANDA[2]}/><At x={38} y={10}><circle r="3.2" fill={RWANDA[1]}/><Rays count={12} from={4.6} to={6.4} colour={RWANDA[1]} width={1.1}/></At></At></At>;

// Africa, from the real coast in degrees east and south. Drawn small, so only the main turns are kept.
export const AFRICA = 'M-6-35.8L3-37 10-37.300 10.500-34 13-32.900 20-31 22-32.800 30-31.200 32.500-30 35.500-24 37.200-20 39-15.500 43-12 51.200-11.800 45.500-2 39.700 4 40.500 11 40 16 35 20 35.500 24 32.800 26 31 30 26 34 20 34.800 18.300 34 15 27 12 18 13.500 12 12 6 9 1 9.500-4 6-4.300 3.400-6.400-.2-5.500-4-5.200-7.700-4.400-10.800-6.300-13.700-9.500-17.400-14.700-17-21-15-24.500-13-27.700-9.600-30.400-7.600-33.600ZM49.200 12L50.400 15.500 47 25 44 25 43.500 22 44.400 16Z';
export const Africa = ({ fill, s = 0.62 }) => <path d={AFRICA} transform={`scale(${s}) translate(-17 1)`} fill={fill} strokeLinejoin="round" stroke={fill} strokeWidth="1.500"/>;
