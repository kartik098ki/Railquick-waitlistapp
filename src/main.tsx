import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { initNativeApiBridge } from './lib/nativeApiBridge';
import { App } from './App';

initNativeApiBridge();

if (typeof document !== 'undefined') {
  document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
