import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In dev: Vite runs on :5173, Express on :3000.
// The proxy forwards /api/* from Vite → Express so frontend code can
// always call relative paths like fetch('/api/hello') in both dev and prod.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true
      }
    }
  },
  build: {
    outDir: 'dist',
    sourcemap: false
  }
});
