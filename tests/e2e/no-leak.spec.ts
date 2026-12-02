/**
 * The most important tests in the project: passwords must never be
 * transmitted, stored, or placed in URLs, on any page.
 */
import { expect, test } from '@playwright/test';
import { CANARY, SENSITIVE_PAGES, findLeaks, mockHibp, recordRequests, sha1Upper } from './helpers';

const HASH = sha1Upper(CANARY);
const SECRETS = [CANARY, HASH, HASH.slice(5)];

async function typeIntoAllPasswordFields(page: import('@playwright/test').Page) {
  const fields = page.locator('[data-pw-input], [data-inspiration]');
  const n = await fields.count();
  for (let i = 0; i < n; i += 1) {
    await fields.nth(i).click();
    await fields.nth(i).pressSequentially(CANARY, { delay: 5 });
  }
  return n;
}

async function assertNothingStored(page: import('@playwright/test').Page) {
  const state = await page.evaluate(async () => ({
    local: Object.keys(localStorage).length,
    session: Object.keys(sessionStorage).length,
    cookie: document.cookie,
    idb: (await indexedDB.databases?.())?.length ?? 0,
    url: location.href,
    title: document.title,
  }));
  expect(state.local).toBe(0);
  expect(state.session).toBe(0);
  expect(state.cookie).toBe('');
  expect(state.idb).toBe(0);
  expect(state.url).not.toContain(CANARY);
  expect(decodeURIComponent(state.url)).not.toContain(CANARY);
  expect(state.title).not.toContain(CANARY);
  const cookies = await page.context().cookies();
  expect(cookies).toHaveLength(0);
}

for (const path of SENSITIVE_PAGES) {
  test(`typed passwords are never transmitted or stored: ${path}`, async ({ page }) => {
    const hibp = await mockHibp(page, () => '');
    const log = recordRequests(page);
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    const before = log.length;

    await typeIntoAllPasswordFields(page);
    // Let debounced analysis run and any lazy chunks load.
    await page.waitForTimeout(800);
    await page.waitForLoadState('networkidle');

    const during = log.slice(before);
    // While typing, the only acceptable requests are same-origin static chunks (e.g. the estimator).
    for (const r of during) {
      expect(new URL(r.url).origin, `unexpected request while typing: ${r.url}`).toBe(new URL(page.url()).origin);
      expect(r.method).toBe('GET');
      expect(r.postData).toBeNull();
      expect(r.url).toMatch(/\/_astro\//);
    }
    expect(hibp, 'breach API must not be called while typing').toHaveLength(0);
    expect(findLeaks(log, SECRETS)).toEqual([]);
    await assertNothingStored(page);
  });
}

test('no page ever contacts a third-party origin on load', async ({ page }) => {
  const log = recordRequests(page);
  for (const path of SENSITIVE_PAGES) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
  }
  const origin = new URL(page.url()).origin;
  const external = log.filter((r) => new URL(r.url).origin !== origin);
  expect(external.map((r) => r.url)).toEqual([]);
});

test('generated passwords are never transmitted or stored', async ({ page }) => {
  const log = recordRequests(page);
  const generated: string[] = [];

  await page.goto('/random-password-generator/');
  await page.getByRole('button', { name: 'Regenerate' }).click();
  generated.push((await page.locator('[data-value]').textContent()) ?? '');

  await page.goto('/passphrase-generator/');
  await page.getByRole('button', { name: 'Regenerate' }).click();
  generated.push((await page.locator('[data-value]').textContent()) ?? '');

  await page.goto('/memorable-password-generator/');
  await expect(page.locator('.pw-item')).toHaveCount(5);
  generated.push(...(await page.locator('.pw-item__value').allTextContents()));

  await page.waitForLoadState('networkidle');
  expect(generated.every((g) => g.length >= 8)).toBe(true);
  expect(findLeaks(log, generated)).toEqual([]);
  await assertNothingStored(page);
});

test('breach check sends only a 5-character prefix, only on request, with padding and no credentials', async ({ page }) => {
  const calls = await mockHibp(page, () => '0018A45C4D1DEF81644B54AB7F969B88D65:1\n');
  const log = recordRequests(page);
  await page.goto('/password-breach-checker/');
  await page.locator('[data-pw-input]').pressSequentially(CANARY, { delay: 5 });
  await page.waitForTimeout(500);
  expect(calls, 'no request before the button is pressed').toHaveLength(0);

  await page.getByRole('button', { name: 'Check for breaches' }).click();
  await expect(page.locator('[data-not-found]')).toBeVisible();

  expect(calls).toHaveLength(1);
  const call = calls[0]!;
  expect(call.method).toBe('GET');
  expect(call.url).toBe(`https://api.pwnedpasswords.com/range/${HASH.slice(0, 5)}`);
  expect(call.headers['add-padding']).toBe('true');
  expect(call.headers['cookie']).toBeUndefined();
  expect(call.headers['referer']).toBeUndefined();
  expect(findLeaks(log, SECRETS)).toEqual([]);
  await expect(page.locator('[data-prefix]')).toHaveText(HASH.slice(0, 5));
});

test('password fields are wiped when leaving the page', async ({ page }) => {
  await page.goto('/password-strength-checker/');
  await page.locator('[data-pw-input]').fill(CANARY);
  await page.goto('/about/');
  await page.goBack();
  await expect(page.locator('[data-pw-input]')).toHaveValue('');
});

test('password inputs have hardened attributes and are not inside forms', async ({ page }) => {
  for (const path of SENSITIVE_PAGES) {
    await page.goto(path);
    const inputs = page.locator('[data-pw-input]');
    for (let i = 0; i < (await inputs.count()); i += 1) {
      const el = inputs.nth(i);
      await expect(el).toHaveAttribute('autocomplete', 'off');
      await expect(el).toHaveAttribute('spellcheck', 'false');
      await expect(el).toHaveAttribute('autocapitalize', 'off');
      expect(await el.evaluate((n) => n.closest('form'))).toBeNull();
    }
    expect(await page.locator('form').count()).toBe(0);
  }
});
