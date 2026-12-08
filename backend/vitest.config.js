import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['**/*.test.js'],
    exclude: ['**/node_modules/**', '**/dist/**', '**/*.integration.test.js'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      exclude: ['**/node_modules/**', '**/*.test.js', '**/scripts/**', '**/config/**'],
    },
    testTimeout: 15000,
    hookTimeout: 10000,
    setupFiles: ['./tests/setup.js'],
    server: {
      deps: {
        inline: ['@huggingface/transformers', '@google/generative-ai'],
      },
    },
  },
});