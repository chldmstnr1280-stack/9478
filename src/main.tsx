import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';
import { IN_TOSS } from './lib/toss';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// 토스 미니앱에서는 토스가 번들을 관리하므로 서비스 워커를 쓰지 않아요.
if ('serviceWorker' in navigator && import.meta.env.PROD && !IN_TOSS) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
