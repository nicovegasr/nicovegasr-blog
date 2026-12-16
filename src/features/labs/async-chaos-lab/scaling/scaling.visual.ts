import { expect, test } from '@playwright/test';
import { buildLabPath } from '@/i18n/routes';
import { BASE_RATE_LIMITS, scalingDefaults, TARGET_SECONDS, TICK_MILLISECONDS, TICK_SECONDS } from './engine';

test('scaling shows in-flight payments, a rejected request, and a completed mission', async ({ page }) => {
  const now = new Date('2026-01-01T12:00:00Z');
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now.getTime() + 1000);
  await page.goto(buildLabPath('es', 'scaling'));
  await page.evaluate(() => document.fonts.ready);

  const game = page.locator('scaling-lab');
  const dialog = game.locator('dialog');
  const action = async (name: string) => {
    await game.locator(`[data-action="${name}"]`).first().click({ force: true });
    await page.mouse.move(0, 0);
  };

  await expect(dialog).toBeVisible();
  await expect(page).toHaveScreenshot('introduction.png');
  await action('modal-primary');
  await expect(page).toHaveScreenshot('ready.png');

  // One more worker than the included payment service quota.
  for (let workers = scalingDefaults().workers; workers <= BASE_RATE_LIMITS[1]; workers++) {
    await action('more');
  }
  await action('play');
  await page.clock.runFor(TICK_MILLISECONDS);
  await expect(game).toHaveAttribute('data-phase', 'running');
  await expect(game.locator('[data-location="active-0"] > button').first()).toBeVisible();
  await expect(page).toHaveScreenshot('processing.png');

  await page.clock.runFor(TICK_MILLISECONDS * scalingDefaults().durations[0]);
  await expect(game).toHaveAttribute('data-phase', 'rate-limited');
  await expect(dialog).toContainText('HTTP 429');
  await expect(page).toHaveScreenshot('rate-limited.png');

  await action('close');
  await action('less');
  // The mission can be won with two workers holding four payments each and one extra payment service slot.
  for (let concurrency = scalingDefaults().concurrencyPerWorker; concurrency < 4; concurrency++) {
    await action('concurrency-more');
  }
  await action('grow:1');
  await action('play');
  await page.clock.runFor(TICK_MILLISECONDS * (TARGET_SECONDS / TICK_SECONDS));
  await expect(game).toHaveAttribute('data-phase', 'complete');
  await expect(dialog).toContainText('MISIÓN SUPERADA');
  await expect(page).toHaveScreenshot('outcome.png');
});
