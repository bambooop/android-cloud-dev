import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const heroVrmPath = fileURLToPath(
  new URL('./public/models/hero.vrm', import.meta.url),
);

export default defineConfig({
  base: process.env.VITE_BASE || './',
  define: {
    __HAS_HERO_VRM__: JSON.stringify(existsSync(heroVrmPath)),
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          postprocessing: ['postprocessing'],
          vrm: ['@pixiv/three-vrm'],
        },
      },
    },
  },
  server: {
    port: 5173,
    host: true,
  },
  preview: {
    port: 4173,
    host: '127.0.0.1',
  },
});
