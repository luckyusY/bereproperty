import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, Boxes, CircleSlash2, Flame, Hourglass, Ruler, Sparkles, Star, Tag } from 'lucide-react';
import { useMarket } from './components.jsx';
import { factOf, labelsOf } from './badges.js';
import { view3d } from './shapes.js';

// A small turning cube, the sign for "this one opens in 3D".
export const Cube = () => <span className="cube" aria-hidden="true"><i/><i/><i/><i/></span>;

const icons = { out: CircleSlash2, low: Hourglass, cut: ArrowDown, pick: Star, hot: Flame, new: Sparkles, best: Tag };
// Labels at the corner of the photo. Their end is cut like the roof of the logo.
export function ProductLabels({ product, className = '' }) {
  const labels = labelsOf(product, useMarket());
  return labels.length > 0 && <span className={`labels ${className}`}>{labels.map(({ kind, text, words }, index) => { const Icon = icons[kind]; return <span key={kind} className={`label label-${kind}`} style={{ '--turn': index }}><span className="visually-hidden">{words}. </span><i aria-hidden="true"><Icon size={14} strokeWidth={2.6} fill={kind === 'pick' ? 'currentColor' : 'none'}/></i><b aria-hidden="true">{text}</b></span>; })}</span>;
}

export function ProductFact({ product }) {
  const { kind, text, dots } = factOf(product, useMarket());
  return <span className={`card-fact fact-${kind}`}>{dots ? <span className="fact-dots" aria-hidden="true">{dots.map(colour => <i key={colour} style={{ background: colour }}/>)}</span> : kind === 'sizes' || kind === 'size' ? <Ruler size={15} aria-hidden="true"/> : kind === 'plenty' ? <Boxes size={15} aria-hidden="true"/> : <i className="fact-light" aria-hidden="true"/>}{text}</span>;
}

// Opens the product turning in 3D.
export function In3D({ product }) {
  return product.stock > 0 && view3d(product) && <Link className="card-3d" to={`/products/${product.id}?view=3d`} aria-label={`See ${product.name} in 3D`}><Cube/><span aria-hidden="true">3D</span></Link>;
}
