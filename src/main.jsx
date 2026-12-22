import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider, CartProvider } from './contexts.jsx';
import { MotionRoot } from './motion.jsx';
import App from './App.jsx';
import './styles.css';
import 'lenis/dist/lenis.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <MotionRoot><AuthProvider><CartProvider><App /></CartProvider></AuthProvider></MotionRoot>
    </BrowserRouter>
  </React.StrictMode>,
);

// A page left open across an update asks for a file that no longer exists. Reload once to pick up the new version.
window.addEventListener('vite:preloadError', () => {
  if (Date.now() - Number(sessionStorage.getItem('bereproperty-reloaded') || 0) < 60000) return;
  sessionStorage.setItem('bereproperty-reloaded', Date.now());
  window.location.reload();
});

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
