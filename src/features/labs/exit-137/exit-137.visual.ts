import { expect, test } from '@playwright/test';
import { buildLabPath } from '@/i18n/routes';

test('the first Exit 137 challenge from briefing to result', async ({ page }) => {
  const now = new Date('2026-01-01T12:00:00Z');
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now.getTime() + 1000);
  await page.goto(buildLabPath('es', 'exit-137'));
  await page.evaluate(() => document.fonts.ready);

  const game = page.locator('[data-game]');
  const click = (selector: string) => game.locator(selector).click({ force: true });
  await expect(game).toHaveScreenshot('briefing.png');
  await click('[data-briefing-start]');
  await expect(game).toHaveScreenshot('tutorial.png');
  await click('[data-bubble-skip]');
  await click('[data-card=load-all] [data-place]');
  await click('[data-card=one-by-one] [data-place]');
  await click('[data-run]');
  await page.mouse.move(0, 0);

  await page.clock.runFor(500);
  await expect(game.locator('[data-stage]')).toHaveClass(/is-loading/);
  await expect(game).toHaveScreenshot('loading.png');

  const result = game.locator('[data-result]');
  for (let second = 0; second < 15 && !(await result.isVisible()); second++) {
    await page.clock.runFor(1000);
  }
  await expect(result).toBeVisible();
  await expect(game).toHaveScreenshot('outcome.png');
});
