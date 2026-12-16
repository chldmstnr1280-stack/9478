import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import aitDevtools from '@apps-in-toss/devtools/unplugin';

export default defineConfig({
  // 개발 서버에서만 토스 SDK를 mock으로 바꾸고 DevTools 패널을 띄워요. 프로덕션 빌드에는 포함되지 않아요.
  plugins: [react(), aitDevtools.vite()],
  base: './',
});
