import { expect, test } from '@playwright/test';
import { buildPagePath } from '@/i18n/routes';

/** The trail every 2.5 % of its length, past the camp (which lives by the clock, not the scroll). */
const POSITIONS = Array.from({ length: 41 }, (_, step) => step / 40);
const PARTS = 6;

for (const locale of ['es', 'en'] as const) {
  for (let part = 0; part < PARTS; part++) {
    test(`the ${locale} trail, part ${part + 1}`, async ({ page }) => {
      await page.goto(buildPagePath('home', locale));
      await expect(page.locator('[data-camp-trail]')).toHaveClass(/is-ready/);
      for (const share of POSITIONS.filter((_, index) => index % PARTS === part)) {
        await page.evaluate((target) => {
          const root = document.querySelector<HTMLElement>('[data-camp-trail]');
          if (!root) throw new Error('No trail');
          const top = window.scrollY + root.getBoundingClientRect().top;
          const intro = Math.round(window.innerHeight * 0.5);
          const travel = root.offsetHeight - window.innerHeight - intro;
          window.scrollTo({ top: top + intro + travel * target, behavior: 'instant' });
        }, share);
        // The scene walks to the scroll position: give it time to get there.
        await page.waitForTimeout(2_500);
        await expect(page.locator('[data-camp-stage]')).toHaveScreenshot(`${locale}-${share.toFixed(3)}.png`);
      }
    });
  }
}
