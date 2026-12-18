import { expect, test } from '@playwright/test';
import { mockHibp, sha1Upper } from './helpers';

test.describe('Password Strength Checker', () => {
  test('rates, explains and estimates crack time', async ({ page }) => {
    await page.goto('/password-strength-checker/');
    const input = page.locator('[data-pw-input]');
    await input.fill('password');
    await expect(page.locator('[data-meter-label]')).toHaveText('Very Weak');
    await expect(page.locator('[data-issues]')).toContainText('commonly used password');
    await expect(page.locator('[data-crack-body] tr')).toHaveCount(4);
    await expect(page.locator('.disclaimer')).toContainText('not guarantees');

    await input.fill('v7#Qm2!xLp9@Rt4&Wz8^kD');
    await expect(page.locator('[data-meter-label]')).toHaveText('Very Strong');
    await expect(page.locator('[data-suggestions]')).toContainText('multifactor');
  });

  test('detects substitutions, keyboard patterns and dates', async ({ page }) => {
    await page.goto('/password-strength-checker/');
    const input = page.locator('[data-pw-input]');
    await input.fill('P@ssw0rd');
    await expect(page.locator('[data-issues]')).toContainText('look-alike');
    await input.fill('zxcvbnm,./');
    await expect(page.locator('[data-issues]')).toContainText('keyboard');
    await input.fill('Monday14031992');
    await expect(page.locator('[data-issues]')).toContainText('date');
  });

  test('show/hide and clear buttons work', async ({ page }) => {
    await page.goto('/password-strength-checker/');
    const input = page.locator('[data-pw-input]');
    await input.fill('secret-ish');
    await expect(input).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(input).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Hide password' }).click();
    await expect(input).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Clear' }).click();
    await expect(input).toHaveValue('');
    await expect(page.locator('[data-results]')).toBeHidden();
    await expect(input).toBeFocused();
  });

  test('homepage compact checker works', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-pw-input]').fill('qwerty123');
    await expect(page.locator('[data-meter-label]')).toHaveText('Very Weak');
    await expect(page.locator('[data-compact-summary]')).toContainText('Offline attack');
  });
});

test.describe('Random Password Generator', () => {
  test('defaults to 20 characters with all character types', async ({ page }) => {
    await page.goto('/random-password-generator/');
    const value = page.locator('[data-value]');
    await expect(value).not.toHaveText('Generating…');
    const pw = (await value.textContent())!;
    expect(pw).toHaveLength(20);
    expect(pw).toMatch(/[A-Z]/);
    expect(pw).toMatch(/[a-z]/);
    expect(pw).toMatch(/[0-9]/);
    await expect(page.locator('[data-entropy]')).toContainText('bits');
    await expect(page.locator('[data-single] [data-strength]')).not.toHaveText('Analyzing…');
  });

  test('honors length, character types and exclusions', async ({ page }) => {
    await page.goto('/random-password-generator/');
    await page.locator('[data-length-number]').fill('48');
    await page.locator('[data-length-number]').press('Enter');
    await page.locator('[data-length-number]').blur();
    await page.getByLabel('Symbols (!@#…)').uncheck();
    await page.getByLabel('Exclude these characters').fill('aeiou');
    for (let i = 0; i < 5; i += 1) {
      await page.getByRole('button', { name: 'Regenerate' }).click();
      const pw = (await page.locator('[data-value]').textContent())!;
      expect(pw).toHaveLength(48);
      expect(pw).toMatch(/^[A-Za-z0-9]+$/);
      expect(pw).not.toMatch(/[aeiou]/);
    }
  });

  test('range slider supports 8 to 128', async ({ page }) => {
    await page.goto('/random-password-generator/');
    const range = page.locator('[data-length-range]');
    await expect(range).toHaveAttribute('min', '8');
    await expect(range).toHaveAttribute('max', '128');
    await range.fill('128');
    expect((await page.locator('[data-value]').textContent())!).toHaveLength(128);
    await range.fill('8');
    expect((await page.locator('[data-value]').textContent())!).toHaveLength(8);
  });

  test('shows a clear error when no character types are selected', async ({ page }) => {
    await page.goto('/random-password-generator/');
    for (const label of ['Uppercase (A–Z)', 'Lowercase (a–z)', 'Numbers (0–9)', 'Symbols (!@#…)']) {
      await page.getByLabel(label).uncheck();
    }
    await expect(page.locator('[data-error]')).toContainText('Select at least one');
  });

  test('generates multiple unique passwords', async ({ page }) => {
    await page.goto('/random-password-generator/');
    await page.getByLabel('How many passwords').selectOption('10');
    await expect(page.locator('.pw-item')).toHaveCount(9);
    const values = [(await page.locator('[data-value]').textContent())!, ...(await page.locator('.pw-item__value').allTextContents())];
    expect(new Set(values).size).toBe(10);
  });

  test('copy button copies the password', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-write']);
    // Our Permissions-Policy forbids clipboard *reads* (clipboard-read=()), so capture writes instead.
    await page.addInitScript(() => {
      const original = navigator.clipboard.writeText.bind(navigator.clipboard);
      (window as unknown as { __copied: string[] }).__copied = [];
      navigator.clipboard.writeText = async (text: string) => {
        (window as unknown as { __copied: string[] }).__copied.push(text);
        return original(text);
      };
    });
    await page.goto('/random-password-generator/');
    const pw = (await page.locator('[data-value]').textContent())!;
    await page.getByRole('button', { name: 'Copy password' }).click();
    await expect(page.locator('[data-copy]')).toHaveAttribute('data-copied', 'true');
    await expect(page.locator('[data-copy]')).toContainText('Copied');
    expect(await page.evaluate(() => (window as unknown as { __copied: string[] }).__copied)).toEqual([pw]);
  });

  test('clipboard reads are blocked by Permissions-Policy', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/random-password-generator/');
    const error = await page.evaluate(() => navigator.clipboard.readText().then(() => null, (e: Error) => e.name));
    expect(error).toBe('NotAllowedError');
  });
});

test.describe('Memorable Password Generator', () => {
  test('creates 5 unique, rated suggestions', async ({ page }) => {
    await page.goto('/memorable-password-generator/');
    const items = page.locator('.pw-item');
    await expect(items).toHaveCount(5);
    const values = await page.locator('.pw-item__value').allTextContents();
    expect(new Set(values).size).toBe(5);
    for (const v of values) expect(v.length, v).toBeLessThanOrEqual(30);
    await expect(page.locator('.pw-item .chip').first()).toBeVisible();
    for (const label of await page.locator('.pw-item .chip').allTextContents()) {
      expect(['Strong', 'Very Strong']).toContain(label);
    }
  });

  test('uses inspiration and supports per-item replace', async ({ page }) => {
    await page.goto('/memorable-password-generator/');
    await expect(page.locator('.pw-item')).toHaveCount(5);
    await page.getByLabel(/Inspiration word/).fill('Sunflower');
    await page.getByRole('button', { name: 'Generate 5 passwords' }).click();
    for (const v of await page.locator('.pw-item__value').allTextContents()) {
      expect(v.toLowerCase()).toContain('sunflower');
      expect(v.length, v).toBeLessThanOrEqual(30);
    }
    const first = await page.locator('.pw-item__value').first().textContent();
    await page.getByRole('button', { name: 'Replace suggestion 1' }).click();
    await expect(page.locator('.pw-item__value').first()).not.toHaveText(first!);
    await expect(page.locator('.pw-item')).toHaveCount(5);
  });

  test('silly sentences: themes, long and short kinds, honest ratings, per-item replace', async ({ page }) => {
    await page.goto('/memorable-password-generator/');
    await expect(page.locator('.pw-item')).toHaveCount(5);
    await expect(page.getByLabel(/Inspiration word/)).toBeVisible();

    await page.getByRole('radio', { name: 'Silly sentences' }).check();
    await expect(page.getByLabel(/Inspiration word/)).toBeHidden();
    for (const theme of ['Floral & garden', 'Fantasy', 'Ocean', 'Space']) {
      await page.getByRole('radio', { name: theme }).check();
      await expect(page.locator('.pw-item')).toHaveCount(5);
      const values = await page.locator('.pw-item__value').allTextContents();
      const metas = await page.locator('.pw-item__meta').allTextContents();
      expect(new Set(values).size).toBe(5);
      values.forEach((v, i) => {
        expect(v, v).toMatch(/^(?:[A-Z][a-z]+){3}\d{1,3}(?:[A-Z][a-z]+){1,2}[!@#$%&*?+=]$/);
        const long = i < 3;
        expect(metas[i]).toContain(long ? 'Long sentence' : 'Short sentence');
        expect(v.length, v).toBeLessThanOrEqual(long ? 40 : 30);
        // Ratings never exceed what the generation entropy supports.
        expect(metas[i], v).toMatch(long ? /^(Strong|Moderate)/ : /^(Moderate|Weak)/);
      });
    }
    const first = await page.locator('.pw-item__value').first().textContent();
    await page.getByRole('button', { name: 'Replace suggestion 1' }).click();
    await expect(page.locator('.pw-item__value').first()).not.toHaveText(first!);
    await expect(page.locator('.pw-item__meta').first()).toContainText('Long sentence');

    await page.getByRole('radio', { name: 'Random words' }).check();
    await expect(page.getByLabel(/Inspiration word/)).toBeVisible();
    await expect(page.locator('.pw-item__meta').first()).not.toContainText('sentence');
  });
});

test.describe('Passphrase Generator', () => {
  test('generates words with separator and entropy', async ({ page }) => {
    await page.goto('/passphrase-generator/');
    const value = page.locator('[data-value]');
    await expect(value).not.toHaveText('Generating…');
    expect((await value.textContent())!.split('-').length).toBeGreaterThanOrEqual(6);
    await expect(page.locator('[data-entropy]')).toHaveText('Entropy: 78 bits');

    await page.locator('[data-words-range]').fill('8');
    await page.locator('[data-sep][value=" "]').check();
    const words = (await value.textContent())!.split(' ');
    expect(words).toHaveLength(8);
    await expect(page.locator('[data-entropy]')).toHaveText('Entropy: 103 bits');
  });

  test('supports capitalization, numbers, symbols and custom separators', async ({ page }) => {
    await page.goto('/passphrase-generator/');
    await page.getByRole('radio', { name: 'Title Case' }).check();
    await page.getByLabel('Add a number').check();
    await page.getByLabel('Add a symbol').check();
    await page.getByRole('radio', { name: 'Custom' }).check();
    await expect(page.getByLabel('Custom separator')).toBeVisible();
    await page.getByLabel('Custom separator').fill('*');
    const pp = (await page.locator('[data-value]').textContent())!;
    expect(pp).toContain('*');
    expect(pp).toMatch(/\d{2}/);
    expect(pp.split('*')[0]![0]).toMatch(/[A-Z]/);
  });
});

test.describe('Password Breach Checker', () => {
  test('reports a breached password with its count', async ({ page }) => {
    const hash = sha1Upper('password');
    await mockHibp(page, () => `${hash.slice(5)}:52256179\n0018A45C4D1DEF81644B54AB7F969B88D65:0\n`);
    await page.goto('/password-breach-checker/');
    const button = page.getByRole('button', { name: 'Check for breaches' });
    await expect(button).toBeDisabled();
    await page.locator('[data-pw-input]').fill('password');
    await button.click();
    await expect(page.locator('[data-found]')).toBeVisible();
    await expect(page.locator('[data-count]')).toHaveText('52,256,179 times');
  });

  test('not found is not presented as "safe"', async ({ page }) => {
    await mockHibp(page, () => '0018A45C4D1DEF81644B54AB7F969B88D65:2\n');
    await page.goto('/password-breach-checker/');
    await page.locator('[data-pw-input]').fill('some-unlisted-test-value-81');
    await page.locator('[data-pw-input]').press('Enter');
    await expect(page.locator('[data-not-found]')).toBeVisible();
    await expect(page.locator('[data-not-found]')).toContainText('doesn’t mean the password is strong or safe');
  });

  test('ignores padding entries with a count of zero', async ({ page }) => {
    const hash = sha1Upper('padded-test-value');
    await mockHibp(page, () => `${hash.slice(5)}:0\n`);
    await page.goto('/password-breach-checker/');
    await page.locator('[data-pw-input]').fill('padded-test-value');
    await page.getByRole('button', { name: 'Check for breaches' }).click();
    await expect(page.locator('[data-not-found]')).toBeVisible();
  });

  test('shows an error when the service fails, and clears results on edit', async ({ page }) => {
    await mockHibp(page, () => '', 503);
    await page.goto('/password-breach-checker/');
    const input = page.locator('[data-pw-input]');
    await input.fill('anything');
    await page.getByRole('button', { name: 'Check for breaches' }).click();
    await expect(page.locator('[data-error]')).toBeVisible();
    await expect(page.locator('[data-error-text]')).toContainText('HTTP 503');
    await input.fill('anything-else');
    await expect(page.locator('[data-result]')).toBeHidden();
  });
});

test('contact page assembles the email link', async ({ page }) => {
  await page.goto('/contact/');
  await expect(page.getByRole('link', { name: 'hello@lavendercipher.com' })).toHaveAttribute(
    'href',
    'mailto:hello@lavendercipher.com',
  );
});
