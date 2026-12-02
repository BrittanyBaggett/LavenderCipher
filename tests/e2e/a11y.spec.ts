import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { ALL_PAGES } from './helpers';

for (const path of ALL_PAGES) {
  test(`no serious accessibility violations: ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    const input = page.locator('[data-pw-input]').first();
    if (await input.count()) {
      await input.fill('correct horse battery');
      await page.waitForTimeout(400);
    }
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(
      serious.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')})`),
    ).toEqual([]);
  });
}

test('keyboard: skip link is first and moves focus to main content', async ({ page }) => {
  await page.goto('/password-strength-checker/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main$/);
});

test('keyboard: password field, show/hide and clear are reachable', async ({ page }) => {
  await page.goto('/password-strength-checker/');
  await page.locator('[data-pw-input]').focus();
  await page.keyboard.type('abc123');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Show password' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-pw-input]')).toHaveAttribute('type', 'text');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Clear' })).toBeFocused();
});

test('keyboard: generators dropdown opens and closes with Escape', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/about/');
  const summary = page.locator('.site-nav summary');
  await summary.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.dropdown__menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.dropdown__menu')).toBeHidden();
});
