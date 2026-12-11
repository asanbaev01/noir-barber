/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Functions emulator URL of the api function (project demo-noir, region europe-central2).
const FUNCTIONS_EMULATOR = 'http://127.0.0.1:5001';
const FUNCTION_PATH = '/demo-noir/europe-central2/api';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5180,
    strictPort: true,
    proxy: {
      // /api → the api Cloud Function in the Emulator Suite. Its Express app is mounted on /api,
      // so /api/x becomes /demo-noir/europe-central2/api/api/x. Same origin as the site, like Hosting in production.
      '/api': {
        target: process.env.VITE_DEV_API_TARGET ?? FUNCTIONS_EMULATOR,
        changeOrigin: true,
        rewrite: (path) => (process.env.VITE_DEV_API_TARGET ? path : `${FUNCTION_PATH}${path}`),
      },
    },
  },
  preview: { port: 4180, strictPort: true },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 700,
    sourcemap: true,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    restoreMocks: true,
    testTimeout: 20000,
  },
});
