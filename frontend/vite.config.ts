import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Бэкенд, к которому Vite проксирует запросы; без CORS до этапа 4
const target = process.env.API_TARGET ?? 'http://localhost:1616';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': target,
      '/v3': target,
      '/swagger-ui': target,
    },
  },
});
