// SPDX-License-Identifier: MIT
// Copyright © 2026 SwissMicros GmbH
// The screenshot tests (test/browser): the demo build in a headless Chromium. npm run screens; npm run screens:update
// writes the baselines anew.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/browser/**/*.test.ts'],
    testTimeout: 120_000,
    hookTimeout: 120_000,
    fileParallelism: false,
  },
});
