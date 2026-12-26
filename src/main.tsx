import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register offline service worker cleanly with automatic background updates
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  registerSW({
    immediate: true,
    onOfflineReady() {
      // App shell, audio synth, and 7-tier Chakravyuh engine are ready offline
    },
  });
}

createRoot(document.getElementById('root')!).render(<App />);
