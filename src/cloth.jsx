import React from 'react';
import { categories, slugify } from './data.js';
import './cloth.css';

// What each page wears: a pattern from the material it is about, and a colour (hue, strength). It lies behind the page, very light, and never under words that must be read.
const wear = (motif, h, s) => ({ motif, h, s });
const wardrobe = {
  'Building Materials': wear('brick', 16, 42), Cloth: wear('weave', 335, 34), Decorations: wear('zigzag', 348, 30), 'Electrical & Lighting': wear('wire', 46, 62), 'Electronics & Telecom': wear('wire', 222, 34),
  'Finishing Materials': wear('paver', 28, 38), 'Furniture & Fixtures': wear('grain', 34, 48), 'Garden & Landscaping': wear('leaf', 112, 30), 'HVAC & Ventilation': wear('coil', 196, 40),
  Other: wear('zigzag', 92, 18), 'Plumbing & Water': wear('coil', 208, 46), 'Tools & Equipment': wear('knurl', 42, 52), 'Automotive & Machinery': wear('knurl', 8, 34),
};
const pages = [
  [/^\/$/, wear('zigzag', 36, 46)], [/^\/shop/, wear('zigzag', 96, 24)], [/^\/cart/, wear('weave', 40, 52)], [/^\/saved/, wear('stitch', 10, 48)],
  [/^\/(stores|tenants)\//, wear('brick', 150, 22)], [/^\/(contact|about|features|pricing|deliverypartners)/, wear('hills', 140, 26)], [/^\/calculators/, wear('knurl', 205, 24)], [/^\/account/, wear('stitch', 150, 20)],
];
export const clothOf = category => wardrobe[category] || wardrobe.Other;
export function clothFor(path) {
  if (/\/products\//.test(path)) return null;
  const category = path.startsWith('/categories/') && categories.find(name => path === `/categories/${slugify(name)}`);
  return category ? clothOf(category) : pages.find(([match]) => match.test(path))?.[1] || null;
}
export default function Cloth({ cloth, className = '' }) {
  if (!cloth) return null;
  return <div className={`cloth ${className}`} style={{ '--h': cloth.h, '--s': `${cloth.s}%` }} aria-hidden="true"><i className={`motif-${cloth.motif}`} key={cloth.motif}/></div>;
}
