import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' — build istalgan papka yoki statik hostingda ochilishi uchun nisbiy yo‘llar.
// /api so‘rovlari ishlab chiqishda backend’ga (server/index.mjs, 8787-port) yo‘naltiriladi.
const api = { '/api': { target: 'http://localhost:8787', changeOrigin: true } };

export default defineConfig({
  base: './',
  plugins: [react()],
  server: { host: true, port: 5173, proxy: api },
  preview: { host: true, port: 4173, proxy: api },
});
