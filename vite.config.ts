import { defineConfig } from 'vite'
import { existsSync } from 'node:fs'

export default defineConfig({
  base: process.env.VITE_BASE || './',
  define: { 'import.meta.env.HAS_DEFAULT_VRM': existsSync('public/models/hero.vrm') },
  build: {
    rollupOptions: {
      output: {
        manualChunks: { three: ['three'] },
      },
    },
  },
})
