import React from 'react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import * as m from 'motion/react-m';

const spring = { type: 'spring', stiffness: 240, damping: 28 };

// Movement follows the visitor's own "reduce motion" setting.
export function MotionRoot({ children }) {
  return <LazyMotion features={domAnimation} strict><MotionConfig reducedMotion="user" transition={spring}>{children}</MotionConfig></LazyMotion>;
}

// Props that bring something up into place the first time it is scrolled to. Neighbours in a row follow one another.
export const riseIn = (index = 0) => ({ initial: { opacity: 0, y: 26 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '0px 0px -40px' }, transition: { ...spring, delay: (index % 4) * 0.07 } });

export function CountBadge({ count }) {
  return <m.b key={count} initial={{ scale: count ? 1.7 : 1 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 16 }}>{count}</m.b>;
}

// Sends a small copy of the product photo to the basket, so it is clear where it went.
export function flyToBasket(photo, from3d, picture) {
  const basket = [...document.querySelectorAll('.tab-basket i, .nav-cart')].find(place => place.checkVisibility());
  const start = photo || from3d;
  if (!start || !basket || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const from = start.getBoundingClientRect();
  const to = basket.getBoundingClientRect();
  if (!from.width || from.bottom < 0 || from.top > innerHeight) return;
  const size = Math.min(from.width, from.height, 150);
  const left = from.left + (from.width - size) / 2;
  const top = from.top + (from.height - size) / 2;
  const x = to.left + to.width / 2 - left - size / 2;
  const y = to.top + to.height / 2 - top - size / 2;
  const copy = document.createElement('img');
  copy.src = photo?.currentSrc || photo?.src || picture;
  copy.alt = '';
  copy.className = 'flying-photo';
  Object.assign(copy.style, { left: `${left}px`, top: `${top}px`, width: `${size}px`, height: `${size}px` });
  document.body.append(copy);
  const flight = copy.animate([
    { transform: 'none', opacity: 1 },
    { transform: `translate(${x * 0.45}px, ${y * 0.6 - 40}px) scale(.6)`, opacity: 1, offset: 0.5 },
    { transform: `translate(${x}px, ${y}px) scale(.12)`, opacity: 0.5 },
  ], { duration: 620, easing: 'cubic-bezier(.45,.05,.35,1)' });
  flight.onfinish = flight.oncancel = () => copy.remove();
}
