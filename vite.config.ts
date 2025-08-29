import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import compress from 'vite-plugin-compression';
import { visualizer } from 'rollup-plugin-visualizer';
import { resolve } from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    compress({ algorithm: 'brotliCompress', ext: '.br', deleteOriginFile: false }),
    visualizer({ filename: 'artifacts/bundle/stats.html', gzipSize: true, brotliSize: true })
  ],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-mui': ['@mui/material', '@mui/icons-material', '@emotion/react', '@emotion/styled'],
          'vendor-charts': ['recharts'],
          'react-vendor': ['react', 'react-dom'],
          'redux-vendor': ['@reduxjs/toolkit', 'react-redux'],
        }
      }
    }
  },
  optimizeDeps: {
    include: ['@mui/material', '@emotion/react', '@emotion/styled', 'recharts']
  },
  server: {
    port: 3000,
    proxy: {
      '/v0.9': {
        target: 'http://localhost:8005',
        changeOrigin: true,
      },
      '/v1': {
        target: 'http://localhost:8005',
        changeOrigin: true,
      },
      '/v1.1': {
        target: 'http://localhost:8005',
        changeOrigin: true,
      },
      '/config.js': {
        target: 'http://localhost:8005',
        changeOrigin: true,
      }
    }
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/tests/setup.ts'],
  },
})