import { expect, test } from '@playwright/test';
import { TICK_MILLISECONDS } from '../payment-simulation/engine';
import { openPaymentLab } from '../payment-simulation/visual-playback';

test('the worker repeats an effect when a payment is retried without checkpoints', async ({ page }) => {
  const lab = await openPaymentLab(page, 'worker-steps');
  await expect(lab.dialog).toBeVisible();
  await expect(page).toHaveScreenshot('introduction.png');
  await lab.action('dismiss');
  await expect(page).toHaveScreenshot('ready.png');
  await lab.action('play');

  await page.clock.runFor(TICK_MILLISECONDS);
  await expect(lab.game).toHaveAttribute('data-phase', 'running');
  await expect(page).toHaveScreenshot('processing.png');

  await lab.nextCall('incident');
  await expect(page).toHaveScreenshot('interrupted-step.png');
  await lab.action('play');
  await lab.nextCall('duplicate');
  await expect(page).toHaveScreenshot('outcome.png');
});
