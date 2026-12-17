import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
    // Run in a far-away zone so any accidental use of local time breaks the hours tests.
    env: { TZ: 'America/Los_Angeles' },
  },
});
