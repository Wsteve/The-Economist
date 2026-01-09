
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  define: {
    // 允许在客户端代码中继续使用 process.env.API_KEY
    'process.env.API_KEY': JSON.stringify(process.env.API_KEY || '')
  },
  base: './', // 确保在 GitHub Pages 的子路径下也能正确加载
  build: {
    outDir: 'dist',
    emptyOutDir: true
  }
});
