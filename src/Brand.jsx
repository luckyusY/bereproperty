import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useOccasion } from './festive/calendar.js';

// The logo: a B that is also a house, with its window and its door. The app icons in public/icons are made from this same drawing.
export const MARK = 'M22 42.5C22 41 22.6 39.6 23.7 38.500L45.3 16.500C47.1 14.7 49.9 14.7 51.7 16.500L70.5 35.600C74.3 39.5 73.6 44.8 69.2 48.7 75.6 52.2 79.5 58.7 79.5 66.5 79.5 77.8 71 85 59 85H28.500C24.9 85 22 82.1 22 78.500ZM40.5 37.500V46A1.5 1.5 0 0 0 42 47.500H55A1.5 1.5 0 0 0 56.5 46V37.500A1.5 1.5 0 0 0 55 36H42A1.5 1.5 0 0 0 40.5 37.500ZM39.5 73H58.500V65.500A9.5 9.5 0 0 0 39.5 65.500Z';
export const Mark = () => <svg className="brand-mark" viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" fillRule="evenodd" d={MARK}/></svg>;

// On a special day the logo dresses up. Each day has its own file, and only today's is downloaded.
const wardrobe = import.meta.glob('./festive/logos/*.jsx');
export const loadDress = id => wardrobe[`./festive/logos/${id}.jsx`]?.().then(file => file.default);
export function useDress(id) {
  const [dress, setDress] = useState(null);
  useEffect(() => { let active = true; setDress(null); if (id) loadDress(id)?.then(found => active && setDress({ id, ...found }), () => {}); return () => { active = false; }; }, [id]);
  return dress?.id === id ? dress : null;
}

// The drawings only decorate, so screen readers still hear "BereProperty".
export function Logo({ occasion }) {
  const dress = useDress(occasion);
  return <>
    <span className="brand-symbol"><Mark/>{dress?.hat && <svg className="brand-art brand-hat" viewBox="0 0 100 100" aria-hidden="true">{dress.hat}</svg>}</span>
    <span className="brand-name">Bere<span>Property</span>{dress?.name && <svg className="brand-art" viewBox="0 -106.6 637.2 136.6" preserveAspectRatio="none" aria-hidden="true">{dress.name}</svg>}</span>
  </>;
}
export default function Brand({ footer = false }) {
  const occasion = useOccasion();
  return <Link to="/" className={`brand ${footer ? 'brand-light' : ''}`} data-season={occasion?.id} title={occasion?.hello}><Logo occasion={occasion?.id}/></Link>;
}
