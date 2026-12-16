import { defineConfig } from '@playwright/test';
import base from './playwright.config';

/**
 * Screenshots to check that a change leaves the page as it was, pixel for pixel.
 * Not part of CI: they compare two builds of the same machine, not a stored image.
 *
 *   on main:        npm run test:visual:baseline
 *   on the branch:  npm run test:visual
 *
 * The baseline stays in .visual-baseline/ (ignored by git).
 */
export default defineConfig({
  ...base,
  testMatch: '**/*.visual.ts',
  snapshotPathTemplate: '.visual-baseline/{testFileName}/{arg}{ext}',
  retries: 0,
  reporter: [['line']],
  expect: { toHaveScreenshot: { maxDiffPixels: 0, animations: 'disabled' } },
});
