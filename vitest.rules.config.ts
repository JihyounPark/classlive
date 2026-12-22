import { defineConfig } from 'vitest/config';

// Firestore 에뮬레이터가 켜져 있어야 한다. `npm run e2e`가 켜고 끈다.
export default defineConfig({
  test: { include: ['tests/rules/**/*.test.ts'], testTimeout: 40_000 },
});
