/**
 * Shared Playwright test with an automatic fixture that stubs Cloudflare Web
 * Analytics, so test runs never load the real beacon or send page views.
 * The stub still lets tests confirm WHICH pages request the beacon.
 */
import { test as base, expect } from '@playwright/test';

export const ANALYTICS_SCRIPT_ORIGIN = 'https://static.cloudflareinsights.com';
export const ANALYTICS_REPORT_ORIGIN = 'https://cloudflareinsights.com';

export const test = base.extend<{ stubAnalytics: void }>({
  stubAnalytics: [
    async ({ page }, use) => {
      await page.route(`${ANALYTICS_SCRIPT_ORIGIN}/**`, (route) =>
        route.fulfill({ status: 200, contentType: 'text/javascript', body: '/* analytics stub */' }),
      );
      await page.route(`${ANALYTICS_REPORT_ORIGIN}/**`, (route) => route.fulfill({ status: 204 }));
      await use();
    },
    { auto: true },
  ],
});

export { expect };
