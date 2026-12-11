import { defineConfig } from 'vitest/config';

// Security Rules tests: run inside `firebase emulators:exec` (Firestore 8080, Storage 9199).
export default defineConfig({
  test: {
    include: ['rules-tests/**/*.test.ts'],
    environment: 'node',
    fileParallelism: false,
    testTimeout: 20000,
    hookTimeout: 30000,
  },
});
