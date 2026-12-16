import { expect, test } from '@playwright/test';
import { TICK_MILLISECONDS } from '../payment-simulation/engine';
import { openPaymentLab } from '../payment-simulation/visual-playback';

test('the queue survives a crash and duplicates an unprotected record', async ({ page }) => {
  const lab = await openPaymentLab(page, 'async-chaos-lab');
  await expect(lab.dialog).toBeVisible();
  await expect(page).toHaveScreenshot('introduction.png');
  await lab.action('dismiss');
  await expect(page).toHaveScreenshot('ready.png');
  await lab.game.locator('[data-setting=storage]').selectOption('db');
  await lab.action('play');

  await page.clock.runFor(TICK_MILLISECONDS);
  await expect(lab.game).toHaveAttribute('data-phase', 'running');
  await expect(page).toHaveScreenshot('processing.png');

  await lab.nextCall('incident');
  await expect(page).toHaveScreenshot('worker-crash.png');
  await lab.action('play');
  await lab.nextCall('incident');
  await lab.action('play');
  await lab.nextCall('duplicate');
  await expect(page).toHaveScreenshot('outcome.png');
});
