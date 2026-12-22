import React from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useMarket } from './components.jsx';
import { colours, isLow, isNew } from './data.js';
import { siblingsOf, view3d } from './shapes.js';

// A small turning cube, the sign for "this one opens in 3D".
export const Cube = () => <span className="cube" aria-hidden="true"><i/><i/><i/><i/></span>;

// Every product carries one shop tag with the fact that helps most: running out first, then new, then choices, then 3D.
function tagFor(product, market) {
  if (product.stock <= 0) return { kind: 'out', body: <>Out of<br/>stock</>, words: 'Out of stock' };
  if (isLow(product)) return { kind: 'low', body: <><b>{product.stock}</b>left</>, words: `Only ${product.stock} left` };
  if (isNew(product)) return { kind: 'new', body: <><b>New</b>this week</>, words: 'New this week' };
  const range = siblingsOf(product, market);
  const choices = range?.items.filter(({ item }) => item.stock > 0) || [];
  const in3d = view3d(product);
  if (choices.length > 1 && (range.by === 'size' || !in3d)) return range.by === 'size'
    ? { kind: 'range', body: <><b>{choices.length}</b>sizes</>, words: `Comes in ${choices.length} sizes` }
    : { kind: 'range', body: <><b>{choices.length}</b>colours<span className="tag-dots">{choices.slice(0, 5).map(({ item, option }) => <i key={item.id} style={{ background: colours[option.toLowerCase()][0] }}/>)}</span></>, words: `Comes in ${choices.length} colours` };
  if (in3d) return { kind: '3d', body: <><Cube/>See in 3D</>, words: `See ${product.name} in 3D`, to: `/products/${product.id}?view=3d` };
  return { kind: 'stock', body: <><Check size={20} strokeWidth={3}/>In stock</>, words: 'In stock' };
}

export function ProductBadge({ product }) {
  const { items } = useMarket();
  const { kind, body, words, to } = tagFor(product, items);
  const inside = <><span className="visually-hidden">{words}</span><span className="tag-card" aria-hidden="true">{body}</span></>;
  return to ? <Link className={`shop-tag tag-${kind}`} to={to}>{inside}</Link> : <span className={`shop-tag tag-${kind}`}>{inside}</span>;
}
