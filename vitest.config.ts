// SPDX-License-Identifier: MIT
// Copyright © 2026 SwissMicros GmbH
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    // the screenshot tests need the demo build and a Chromium: npm run screens
    exclude: ['test/browser/**', '**/node_modules/**'],
    testTimeout: 30_000,
  },
});
