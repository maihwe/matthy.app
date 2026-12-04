import { defineConfig } from 'vite';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/static/dashboard/' : '/app/',
  oxc: { jsx: { runtime: 'automatic' } },
  build: {
    outDir: '../static/dashboard',
    emptyOutDir: true,
  },
  server: {
    proxy: { '/api': 'http://127.0.0.1:8000' },
  },
}));
