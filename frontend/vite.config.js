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
    sourcemap: true,
    // esbuild minification (faster and smaller than terser)
    minify: 'esbuild',
    // Target modern browsers (covers 95%+ of global traffic)
    target: 'es2020',
    rollupOptions: {
      output: {
        // Split large vendor libs into separate chunks
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          charts: ['recharts'],
          pdf: ['jspdf', 'html2canvas'],
        },
        // Consistent asset naming for long-term caching
        chunkFileNames: 'assets/[name]-[hash].js',
        entryFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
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
