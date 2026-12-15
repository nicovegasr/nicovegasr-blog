import { expect, test, type Page } from '@playwright/test';

test('the blog index shows nine articles per page and searches across every page', async ({ page }) => {
  await page.goto('/contenido/blog/');
  const visiblePosts = page.locator('.post-list > li:not([hidden])');
  await expect(visiblePosts).toHaveCount(9);

  await page.locator('[data-post-pagination] [data-page="2"]').click();
  await expect(page).toHaveURL(/\?page=2$/);
  await expect(page.locator('[data-page="2"]')).toHaveAttribute('aria-current', 'page');
  const secondPageFirstSlug = await visiblePosts.first().locator('[data-slug]').getAttribute('data-slug');

  await page.reload();
  await expect(visiblePosts.first().locator('[data-slug]')).toHaveAttribute('data-slug', secondPageFirstSlug!);

  await page.locator('.post-search .input').fill('spring batch');
  await expect(page.locator('[data-post-pagination]')).toBeHidden();
  await expect(visiblePosts).toHaveCount(3);
});

const gallery = '#friend-blogs';

async function openGallery(page: Page) {
  await page.clock.install();
  await page.goto('/contenido/blog/');
  const section = page.locator(gallery);
  await section.locator('.coverflow-stage').scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  return { section, centred: section.locator('[data-slide][data-position="0"]') };
}

test('all nine blog links remain available without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/contenido/blog/');
  await expect(page.locator(`${gallery} a`)).toHaveCount(9);
  await expect(page.locator(`${gallery} [data-play]`)).toBeHidden();
  await context.close();
});

test('keyboard focus pauses a visible link and Enter keeps its destination', async ({ page }) => {
  const { section, centred } = await openGallery(page);
  await section.locator('[data-play]').focus();
  await page.keyboard.press('Tab');
  const link = centred;
  await expect(link).toBeFocused();
  await expect(section.getByRole('button', { name: 'Reanudar', exact: true })).toBeVisible();
  const destination = await link.getAttribute('href');
  await page.keyboard.press('ArrowRight');
  await page.clock.runFor(1000);
  await expect(section.locator('[data-slide][data-position="0"]')).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await page.clock.runFor(1000);
  await expect(section.locator('[data-slide][data-position="0"]')).toHaveAttribute('href', destination!);
  await page
    .context()
    .route(destination!, (route) => route.fulfill({ body: '<h1>Blog destination</h1>', contentType: 'text/html' }));
  const opened = page.waitForEvent('popup');
  await page.keyboard.press('Enter');
  // Blogs open in a new tab so the reader keeps this page.
  await expect(await opened).toHaveURL(destination!);
  await expect(page).toHaveURL(/\/contenido\/blog\/$/);
});
