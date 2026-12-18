import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    // Target modern browsers (covers 95%+ of global traffic)
    target: 'es2020',
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'charts', test: /node_modules[\/](recharts|d3-[^/]+)/ },
            { name: 'vendor', test: /node_modules[\/](react|react-dom|react-router|react-router-dom)[\/]/ },
          ],
        },
      },
    },
    // Warn on chunks > 1MB (esbuild minified)
    chunkSizeWarningLimit: 1000,
  },
  // Pre-bundle: avoid re-bundling on each dev start
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-router-dom'],
  },
});
