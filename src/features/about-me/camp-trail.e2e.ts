import { expect, test, type Page } from '@playwright/test';
import { buildPagePath } from '@/i18n/routes';
import { ACHIEVEMENTS } from '@/shared/achievements/catalogue';
import type { Locale } from '@/i18n/locale';
import { MOOR, contactAt, trailLength } from '@/features/about-me/components/camp-trail/scene/trail-timeline';
import { scrollShareAt } from '@/features/about-me/components/camp-trail/trail-scroll';

const texts = {
  es: { role: 'Ingeniero de software', contributions: 'Lo que aporto', skills: 'Lo que conozco', contact: 'Escríbeme' },
  en: { role: 'Software engineer', contributions: 'What I bring', skills: 'What I know', contact: 'Write to me' },
} as const;

const phones = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 706, height: 851 },
];

/** Scrolls to a share of the trail (0 at its start, 1 at its end) and lets the scene catch up. */
const scrollTrailTo = async (page: Page, share: number) => {
  await page.evaluate((target) => {
    const root = document.querySelector<HTMLElement>('[data-camp-trail]');
    if (!root) throw new Error('No trail');
    const top = window.scrollY + root.getBoundingClientRect().top;
    const intro = Math.round(window.innerHeight * 0.5);
    const travel = root.offsetHeight - window.innerHeight - intro;
    window.scrollTo({ top: top + intro + travel * target, behavior: 'instant' });
  }, share);
};

const panelText = (page: Page, key: string) => page.locator(`[data-camp-stage] [data-t="${key}"]`);

for (const locale of ['es', 'en'] as const satisfies readonly Locale[]) {
  test.describe(`the ${locale} trail on a wide screen`, () => {
    test('opens on the camp with the hero and hides the plain page', async ({ page }) => {
      await page.goto(buildPagePath('home', locale));
      const stage = page.locator('[data-camp-stage]');
      await expect(stage.getByRole('heading', { level: 1 })).toHaveText('Nicolás Vegas');
      await expect(stage).toContainText(texts[locale].role);
      await expect(page.locator('.camp-summary')).toBeHidden();
      await expect(page.locator('[data-camp-trail]')).toHaveClass(/is-ready/);
    });

    test('the first scroll plays the clouds and lands on what I bring', async ({ page }) => {
      await page.goto(buildPagePath('home', locale));
      await expect(page.locator('[data-camp-trail]')).toHaveClass(/is-ready/);
      await page.mouse.move(640, 400);
      await page.mouse.wheel(0, 200);
      await expect(panelText(page, 'section')).toHaveText(texts[locale].contributions, { timeout: 5_000 });
    });

    test('walks to what I know and ends with a way to get in touch', async ({ page }) => {
      await page.goto(buildPagePath('home', locale));
      await expect(page.locator('[data-camp-trail]')).toHaveClass(/is-ready/);
      // The scene walks to the scroll position instead of jumping: a slow runner needs longer to get there.
      await scrollTrailTo(page, 0.45);
      await expect(panelText(page, 'section')).toHaveText(texts[locale].skills, { timeout: 15_000 });

      // The build has no GitHub token: past the moment the contact card shows, the trail ends there.
      await scrollTrailTo(page, scrollShareAt(contactAt() + MOOR.contactFade, trailLength(false)));
      const contact = page.locator('[data-camp-stage]').getByRole('link', { name: texts[locale].contact });
      await expect(contact).toBeVisible({ timeout: 15_000 });
      // Visible is not enough: a card at opacity 0 is still visible to Playwright.
      await expect(page.locator('[data-camp-stage] [data-s="hireS"]')).toHaveCSS('opacity', '1');
      await expect(contact).toHaveAttribute('href', /^mailto:/);
    });
  });
}

test('stops painting while the trail stands still, and starts again on the next scroll', async ({ page }) => {
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) => {
      (window as unknown as { paints: number }).paints = ((window as unknown as { paints?: number }).paints ?? 0) + 1;
      return request(callback);
    };
  });
  const framesIn = async (milliseconds: number) => {
    const before = await page.evaluate(() => (window as unknown as { paints: number }).paints);
    await page.waitForTimeout(milliseconds);
    return (await page.evaluate(() => (window as unknown as { paints: number }).paints)) - before;
  };
  await page.goto('/');
  await expect(page.locator('[data-camp-trail]')).toHaveClass(/is-ready/);
  await scrollTrailTo(page, 0.45);
  await expect(panelText(page, 'section')).toHaveText(texts.es.skills, { timeout: 15_000 });
  await page.waitForTimeout(2_000);
  expect(await framesIn(1_000)).toBe(0);

  await scrollTrailTo(page, 0.2);
  await expect(panelText(page, 'section')).not.toHaveText(texts.es.skills, { timeout: 15_000 });
});

test('the stone thrown at a bush wakes the wolf', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-camp-trail]')).toHaveClass(/is-ready/);
  await page.locator('[data-on="click:hit0"]').click({ force: true });
  const wolf = page.locator('[data-s="wolfS"]');
  await expect(wolf).toBeVisible({ timeout: 3_000 });
  await expect(wolf.locator('div')).toHaveAttribute('style', /lobo\.webp/);
});

test('waking the wolf unlocks an achievement that the header keeps for the next visit', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-camp-trail]')).toHaveClass(/is-ready/);
  const badge = page.getByRole('banner').getByRole('button', { name: /Logros/ });
  await expect(badge).toContainText(`0/${ACHIEVEMENTS.length}`);

  await page.locator('[data-on="click:hit0"]').click({ force: true });
  await expect(page.getByRole('status')).toContainText('Observador');
  await expect(badge).toContainText(`1/${ACHIEVEMENTS.length}`);

  await page.reload();
  await expect(badge).toContainText(`1/${ACHIEVEMENTS.length}`);
  await badge.click();
  const panel = page.getByRole('region', { name: 'Logros' });
  await expect(panel).toBeVisible();
  await expect(panel.locator('[data-achievement="home/watcher"]')).toHaveAttribute('data-unlocked', '');
  // A locked one shows its name only: nothing that gives away how to get it.
  const heat = panel.locator('[data-achievement="home/heat"]');
  await expect(heat).toContainText('Qué calor');
  await expect(heat).toContainText('Sin desbloquear', { useInnerText: true });
  await expect(panel).not.toContainText('fuego', { useInnerText: true });
  // Each one takes you where it is won.
  await expect(panel.locator('[data-achievement="async-chaos/on-time"]')).toHaveAttribute(
    'href',
    '/laboratorios/scaling/',
  );
});

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('the same content reads as a plain page', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-camp-trail]')).toBeHidden();
    const summary = page.locator('.camp-summary');
    await expect(summary.getByRole('heading', { level: 1 })).toHaveText('Nicolás Vegas');
    await expect(summary.getByRole('heading', { level: 2, name: texts.es.contributions })).toBeVisible();
    await expect(summary.getByRole('link', { name: texts.es.contact })).toHaveAttribute('href', /^mailto:/);
  });
});

for (const viewport of phones) {
  test.describe(`on a ${viewport.width}px phone`, () => {
    test.use({ viewport });

    for (const locale of ['es', 'en'] as const) {
      test(`the ${locale} page fits the screen and keeps every link tappable`, async ({ page }) => {
        await page.goto(buildPagePath('home', locale));
        await expect(page.locator('[data-camp-trail]')).toBeHidden();
        const summary = page.locator('.camp-summary');
        await expect(summary).toBeVisible();
        await expect(summary.getByRole('heading', { level: 2, name: texts[locale].skills })).toBeVisible();

        const overflowing = await summary.evaluate((element) => {
          const width = document.documentElement.clientWidth;
          return [element, ...element.querySelectorAll('*')]
            .filter((node) => node.getBoundingClientRect().right > width + 0.5)
            .map((node) => `${node.tagName.toLowerCase()}.${[...node.classList].join('.')}`);
        });
        expect(overflowing).toEqual([]);

        for (const box of await summary
          .locator('a')
          .evaluateAll((links) => links.map((link) => link.getBoundingClientRect().toJSON() as DOMRect))) {
          expect(box.height).toBeGreaterThanOrEqual(43.99);
        }
      });
    }
  });
}
