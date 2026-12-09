import { defineConfig } from 'vite';

// Relative base keeps the build working under any GitHub Pages path
// (https://<owner>.github.io/sidequest/) and from a plain file server.
export default defineConfig({
  base: './',
  build: { outDir: 'dist', sourcemap: false },
  test: { environment: 'jsdom', include: ['tests/**/*.test.js'] },
});
