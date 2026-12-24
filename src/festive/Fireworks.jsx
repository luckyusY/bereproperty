import React, { useEffect, useRef } from 'react';
import { useInView, useReducedMotion } from 'motion/react';
import { useStill } from './still.js';

// The show is loaded only when it is about to be seen, and stops as soon as it is not.
export default function Fireworks({ className = '', running = true, plan, ...options }) {
  const canvas = useRef(null);
  const visible = useInView(canvas, { amount: 0.1 });
  const calm = useReducedMotion();
  const [still] = useStill();
  const on = running && visible && !calm && !still;
  const latest = useRef(options);
  latest.current = options;
  useEffect(() => {
    if (!on) return undefined;
    let stop, gone = false;
    import('./fireworks.js').then(async show => {
      const { words, drawing } = show;
      if (plan) await document.fonts?.load('800 88px Manrope', '0123456789').catch(() => {});
      if (!gone) stop = show.startShow(canvas.current, { ...latest.current, plan: plan?.({ words, drawing }) });
    }, () => {});
    return () => { gone = true; stop?.(); };
  }, [on]);
  return <canvas ref={canvas} className={`fireworks ${className}`} aria-hidden="true"/>;
}
