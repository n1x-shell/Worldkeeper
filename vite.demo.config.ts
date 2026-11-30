import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

/** The project's own page for trying the plan generator in a browser (published beside the handbook on GitHub Pages). */
export default defineConfig({
  root: 'client/plan-demo',
  base: './',
  plugins: [react()],
  css: { postcss: path.resolve(import.meta.dirname, 'postcss.config.js') },
  resolve: { alias: { '@shared': path.resolve(import.meta.dirname, 'shared') } },
  build: { outDir: path.resolve(import.meta.dirname, 'dist-demo'), emptyOutDir: true, chunkSizeWarningLimit: 1500 },
});
