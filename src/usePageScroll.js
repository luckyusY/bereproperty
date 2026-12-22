import { useEffect, useLayoutEffect, useRef } from 'react';
import { useNavigationType } from 'react-router-dom';
import Lenis from 'lenis';

const STORAGE_KEY = 'bereproperty-scroll';
function readPositions() {
  try {
    const positions = JSON.parse(sessionStorage.getItem(STORAGE_KEY)) || {};
    // The router calls every first entry "default", so a newly opened page must not reuse an older one's position.
    if (performance.getEntriesByType('navigation')[0]?.type === 'navigate') delete positions.default;
    return positions;
  } catch { return {}; }
}

function jumpTo(top) {
  if (window.lenis) { window.lenis.resize(); window.lenis.scrollTo(top, { immediate: true, force: true }); }
  else window.scrollTo({ top, behavior: 'instant' });
}

// Lenis smooths the mouse wheel. Touch screens keep their own scrolling, which already follows the finger and is what people expect.
function useSmoothWheel() {
  useEffect(() => {
    const queries = ['(hover: hover) and (pointer: fine)', '(prefers-reduced-motion: no-preference)'].map(query => window.matchMedia(query));
    function setup() {
      window.lenis?.destroy();
      delete window.lenis;
      if (queries.every(query => query.matches)) window.lenis = new Lenis({ autoRaf: true, lerp: 0.12, anchors: true, allowNestedScroll: true, stopInertiaOnNavigate: true });
    }
    setup();
    queries.forEach(query => query.addEventListener('change', setup));
    return () => { queries.forEach(query => query.removeEventListener('change', setup)); window.lenis?.destroy(); delete window.lenis; };
  }, []);
}

// New pages open at the top. Back and Forward return to where the visitor was, waiting for the page to load if needed.
export default function usePageScroll(location) {
  useSmoothWheel();
  const navigation = useNavigationType();
  const positions = useRef(null);
  positions.current ||= readPositions();
  const current = useRef(location);

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    const remember = () => { positions.current[current.current.key] = Math.round(window.scrollY); };
    const store = () => { try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(Object.entries(positions.current).slice(-50)))); } catch { /* Private browsing can refuse storage. */ } };
    window.addEventListener('scroll', remember, { passive: true });
    window.addEventListener('pagehide', store);
    return () => { window.removeEventListener('scroll', remember); window.removeEventListener('pagehide', store); };
  }, []);

  useLayoutEffect(() => {
    const previous = current.current;
    current.current = location;
    if (navigation !== 'POP') {
      const page = search => new URLSearchParams(search).get('page');
      if (previous.pathname !== location.pathname || page(previous.search) !== page(location.search)) jumpTo(0);
      return undefined;
    }
    const target = positions.current[location.key] || 0;
    const giveUpAt = Date.now() + 5000;
    let frame;
    const stop = () => cancelAnimationFrame(frame);
    const restore = () => {
      const reachable = document.documentElement.scrollHeight - window.innerHeight;
      if (reachable >= target) return jumpTo(target);
      if (Date.now() < giveUpAt) frame = requestAnimationFrame(restore);
      return undefined;
    };
    restore();
    const events = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
    events.forEach(name => window.addEventListener(name, stop, { passive: true, once: true }));
    return () => { stop(); events.forEach(name => window.removeEventListener(name, stop)); };
  }, [location.key]);
}
