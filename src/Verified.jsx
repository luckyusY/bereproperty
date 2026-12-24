import React from 'react';

// The seal buyers see next to a shop BereProperty has checked.
export const Seal = ({ size = 18 }) => <svg className="seal" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d="m12 1.2 2.6 2 3.2-.4 1.3 3 3 1.3-.4 3.2 2 2.6-2 2.6.4 3.2-3 1.3-1.3 3-3.2-.4-2.6 2-2.6-2-3.2.4-1.3-3-3-1.3.4-3.2-2-2.6 2-2.6-.4-3.2 3-1.3 1.3-3 3.2.4z" transform="translate(-.02 -.88)"/>{size > 17 && <circle className="seal-ring" cx="12" cy="12.1" r="7.6"/>}<path className="seal-check" d="m7.7 12.2 3 3 5.7-6.1"/></svg>;
export const Verified = ({ short = false }) => <span className={`verified ${short ? 'is-short' : ''}`}><Seal size={short ? 16 : 20}/>{short ? <span className="verified-word">Verified</span> : 'Verified shop'}</span>;
export const VERIFIED_MEANS = 'BereProperty called this shop and checked its name, phone and address.';
