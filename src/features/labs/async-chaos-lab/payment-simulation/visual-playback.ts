import { expect, type Page } from '@playwright/test';
import { buildLabPath } from '@/i18n/routes';
import { TICK_MILLISECONDS } from './engine';

export async function openPaymentLab(page: Page, slug: 'async-chaos-lab' | 'worker-steps') {
  const now = new Date('2026-01-01T12:00:00Z');
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now.getTime() + 1000);
  await page.goto(buildLabPath('es', slug));
  await page.evaluate(() => document.fonts.ready);

  const game = page.locator('payment-lab');
  const dialog = game.locator('dialog[data-outcome]');
  return {
    game,
    dialog,
    async action(name: string) {
      const actions = game.locator(`[data-action="${name}"]`);
      const action = (await dialog.isVisible()) ? dialog.locator(`[data-action="${name}"]`) : actions;
      await action.first().click({ force: true });
      await page.mouse.move(0, 0);
    },
    async nextCall(phase: 'incident' | 'duplicate' | 'won') {
      // The clock includes the actor's reaction and return to station one before a retry.
      for (let tick = 0; tick < 60 && !(await dialog.isVisible()); tick++) {
        await page.clock.runFor(TICK_MILLISECONDS);
      }
      await expect(game).toHaveAttribute('data-phase', phase);
      await expect(dialog).toBeVisible();
    },
  };
}
