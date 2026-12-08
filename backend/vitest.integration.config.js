import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['**/*.integration.test.js'],
    exclude: ['**/node_modules/**', '**/dist/**', '**/*.test.js'],
    coverage: false,
    testTimeout: 30000,
    hookTimeout: 20000,
    setupFiles: ['./tests/integration.setup.js'],
  },
});