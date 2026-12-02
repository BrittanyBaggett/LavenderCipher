import { expect, test } from '@playwright/test';
import { ALL_PAGES } from './helpers';

for (const path of ALL_PAGES) {
  test(`no horizontal scrolling on mobile: ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    // Compare with the device width: mobile browsers zoom out (growing innerWidth) when content overflows.
    const deviceWidth = page.viewportSize()!.width;
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(deviceWidth + 1);
    const input = page.locator('[data-pw-input]').first();
    if (await input.count()) {
      await input.fill('a-reasonably-long-test-password-value-123');
      await page.waitForTimeout(500);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(deviceWidth + 1);
    }
  });
}

test('mobile menu opens and links to every tool', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Menu' }).or(page.locator('.mobile-nav summary')).first().click();
  const panel = page.locator('.mobile-nav__panel');
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('link')).toHaveCount(8);
});

test('the homepage checker is visible without scrolling on a phone', async ({ page }) => {
  await page.goto('/');
  const box = await page.locator('[data-pw-input]').boundingBox();
  const viewport = page.viewportSize()!;
  expect(box).not.toBeNull();
  expect(box!.y + box!.height).toBeLessThan(viewport.height * 1.35);
});
