import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.test.{js,jsx}'],
    exclude: ['node_modules', 'dist', 'src/tests/**/*.integration.test.{js,jsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      exclude: ['node_modules/**', 'src/tests/**', '*.config.js', 'src/main.jsx'],
    },
    testTimeout: 10000,
    hookTimeout: 5000,
    setupFiles: ['./src/tests/setup.js'],
  },
});