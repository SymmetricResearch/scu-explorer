import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Prevent multiple React copies at test time
  resolve: { dedupe: ['react', 'react-dom'] },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/tests/setupTests.ts'],
    globals: true,
    css: true,
    // Only pick up tests from the current submodule
    include: ['src/tests/**/*.test.{ts,tsx}'],
    // Explicitly exclude any pre-init or external copies
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/.*/**',
      '**/scu-explorer-preinit/**',
      // If the superproject has a root vitest, ignore those too
      '../../src/tests/**'
    ],
  },
});
