import { defineConfig } from 'vitest/config';

// The browser checks: headless Chrome against the built site. Run npm run build (or npm run test:release) first.
export default defineConfig({
  test: {
    globals: true,
    include: ['tests/browser/**/*.test.ts'],
    globalSetup: ['tests/browser/setup.ts'],
    testTimeout: 60_000,
    hookTimeout: 60_000,
    fileParallelism: false,
  },
});
