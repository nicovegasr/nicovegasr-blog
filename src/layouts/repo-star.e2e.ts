import { expect, test } from '@playwright/test';

const badge = '<svg xmlns="http://www.w3.org/2000/svg" width="88" height="20"><rect width="88" height="20"/></svg>';

test.beforeEach(async ({ page }) => {
  await page.route('https://img.shields.io/**', (route) =>
    route.fulfill({ contentType: 'image/svg+xml', body: badge }),
  );
});

test('the content panel keeps asking whether the blog was useful, with the accent underline', async ({ page }) => {
  await page.goto('/contenido/blog/');
  const prompt = page.locator('.repo-star span').first();
  await expect(page.locator('.repo-star')).toContainText('¿Te ha servido?');

  const accent = await page.evaluate(() => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--color-accent)';
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });
  await expect(prompt).toHaveCSS('text-decoration-line', 'underline');
  await expect(prompt).toHaveCSS('text-decoration-color', accent);
  await expect(prompt).toHaveCSS('text-decoration-thickness', '2px');
  await expect(prompt).toHaveCSS('text-underline-offset', '4px');
});
