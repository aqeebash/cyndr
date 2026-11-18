import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/montserrat/wght.css';
import '@fontsource/share-tech-mono/latin-400.css';
import './index.css';
import App from './App';
import { isTauri } from './lib/tauri';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Missing #root element');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// The PWA service worker is browser-only. Tauri bundles every asset locally,
// so registering it there would only add a stale cache layer.
if (!isTauri() && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js', { scope: '/' });
  });
}
