import { defineConfig } from 'vitest/config';

/** API integration tests against the Emulator Suite (run through `npm run test:emulators`, never against a real project). */
export default defineConfig({
  test: {
    include: ['test-emulator/**/*.test.ts'],
    setupFiles: ['./test-emulator/setup.ts'],
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
