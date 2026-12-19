import { expect, test } from './fixtures';
import { ALL_PAGES, SENSITIVE_PAGES, watchForErrors } from './helpers';

test.describe('HTTP security headers (from generated _headers)', () => {
  for (const path of ALL_PAGES) {
    test(`headers on ${path}`, async ({ request }) => {
      const res = await request.get(path);
      expect(res.status()).toBe(200);
      const h = res.headers();
      expect(h['strict-transport-security']).toContain('max-age=63072000');
      expect(h['x-content-type-options']).toBe('nosniff');
      expect(h['x-frame-options']).toBe('DENY');
      // Password pages send no Referer; analytics pages send only the origin (required by Cloudflare's collector).
      expect(h['referrer-policy']).toBe(SENSITIVE_PAGES.includes(path) ? 'no-referrer' : 'strict-origin');
      expect(h['cross-origin-opener-policy']).toBe('same-origin');
      expect(h['permissions-policy']).toContain('camera=()');

      const csp = h['content-security-policy'] ?? '';
      expect(csp).toContain("default-src 'none'");
      expect(csp).toContain("script-src 'self'");
      expect(csp).toContain("frame-ancestors 'none'");
      expect(csp).toContain("object-src 'none'");
      expect(csp).not.toContain('unsafe-inline');
      expect(csp).not.toContain('unsafe-eval');
      // Exactly one policy (no comma-joined duplicates).
      expect(csp.split(',').length).toBe(1);

      if (path === '/password-breach-checker/') {
        expect(csp).toContain('connect-src https://api.pwnedpasswords.com;');
      } else if (SENSITIVE_PAGES.includes(path)) {
        expect(csp).toContain("connect-src 'none'");
        expect(csp).not.toContain('cloudflareinsights');
      } else {
        // Informational pages may load Cloudflare Web Analytics, and nothing else third-party.
        expect(csp).toContain("script-src 'self' https://static.cloudflareinsights.com;");
        expect(csp).toContain('connect-src https://cloudflareinsights.com;');
      }
      if (SENSITIVE_PAGES.includes(path)) expect(csp).toContain("script-src 'self';");
      // Exactly one Cache-Control value, always no-transform (blocks CDN script injection).
      expect(h['cache-control']).toContain('no-transform');
      if (SENSITIVE_PAGES.includes(path)) expect(h['cache-control']).toBe('no-store, no-transform');
      else expect(h['cache-control']).toBe('public, max-age=0, must-revalidate, no-transform');
    });
  }

  test('static assets are cacheable and still get security headers', async ({ request, page }) => {
    await page.goto('/');
    const src = await page.locator('script[type="module"][src]').first().getAttribute('src');
    expect(src).toMatch(/^\/_astro\//);
    const res = await request.get(src!);
    expect(res.headers()['cache-control']).toBe('public, max-age=31536000, immutable, no-transform');
    expect(res.headers()['x-content-type-options']).toBe('nosniff');
  });
});

test.describe('pages run without CSP violations or errors', () => {
  for (const path of ALL_PAGES) {
    test(path, async ({ page }) => {
      const errors = await watchForErrors(page);
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      // Exercise the tool so lazily loaded code runs under the CSP / Trusted Types too.
      const input = page.locator('[data-pw-input]').first();
      if (await input.count()) {
        await input.fill('Tr0ub4dor&3');
        await page.waitForTimeout(600);
      }
      expect(errors).toEqual([]);
    });
  }
});

test('no inline scripts anywhere; third-party scripts only analytics, only on informational pages', async ({ page }) => {
  for (const path of ALL_PAGES) {
    await page.goto(path);
    const scripts = await page.locator('script').evaluateAll((els) =>
      els.map((s) => ({ src: s.getAttribute('src'), type: s.getAttribute('type'), inline: (s.textContent ?? '').trim().length > 0 })),
    );
    const sensitive = SENSITIVE_PAGES.includes(path);
    for (const s of scripts) {
      if (s.type === 'application/ld+json') continue;
      expect(s.inline, `inline script on ${path}`).toBe(false);
      const allowed = sensitive ? /^\/_astro\// : /^(\/_astro\/|https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js$)/;
      expect(s.src, `external script on ${path}`).toMatch(allowed);
    }
    if (!sensitive) expect(scripts.some((s) => s.src?.includes('cloudflareinsights')), `analytics on ${path}`).toBe(true);
  }
});

test('password pages never request analytics, even after use', async ({ page }) => {
  const requested: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('cloudflareinsights')) requested.push(`${page.url()} -> ${r.url()}`);
  });
  for (const path of SENSITIVE_PAGES) {
    await page.goto(path);
    const input = page.locator('[data-pw-input]').first();
    if (await input.count()) await input.fill('Tr0ub4dor&3');
    await page.waitForLoadState('networkidle');
  }
  expect(requested).toEqual([]);
});

test('framing is refused (clickjacking protection)', async ({ request }) => {
  const res = await request.get('/password-strength-checker/');
  expect(res.headers()['x-frame-options']).toBe('DENY');
});

test('unknown routes return the 404 page with security headers', async ({ request }) => {
  const res = await request.get('/definitely-not-a-page/');
  expect(res.status()).toBe(404);
  expect(res.headers()['content-security-policy']).toContain("default-src 'none'");
});
