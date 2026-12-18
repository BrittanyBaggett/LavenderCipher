import { createHash } from 'node:crypto';
import type { Page, Request } from '@playwright/test';

export const SENSITIVE_PAGES = [
  '/',
  '/password-strength-checker/',
  '/random-password-generator/',
  '/memorable-password-generator/',
  '/passphrase-generator/',
  '/password-breach-checker/',
];

export const CONTENT_PAGES = [
  '/learn/',
  '/learn/how-to-create-a-strong-password/',
  '/learn/passwords-vs-passphrases/',
  '/learn/password-entropy-explained/',
  '/learn/how-password-cracking-works/',
  '/learn/why-password-reuse-is-dangerous/',
  '/learn/how-to-check-if-your-password-was-compromised/',
  '/learn/password-manager-benefits/',
  '/learn/multifactor-authentication/',
  '/learn/password-security-myths/',
  '/learn/passkeys-explained/',
  '/learn/what-to-do-after-a-data-breach/',
  '/about/',
  '/security/',
  '/privacy/',
  '/terms/',
  '/affiliate-disclosure/',
  '/contact/',
];

export const ALL_PAGES = [...SENSITIVE_PAGES, ...CONTENT_PAGES];

/** A distinctive password that must never appear in any network traffic. */
export const CANARY = 'Lc-Canary!Vx93#qTz-PlumOrbit';

export function sha1Upper(value: string): string {
  return createHash('sha1').update(value).digest('hex').toUpperCase();
}

export interface Recorded {
  url: string;
  method: string;
  headers: Record<string, string>;
  postData: string | null;
  resourceType: string;
}

/** Records every request the page makes (including headers and bodies). */
export function recordRequests(page: Page): Recorded[] {
  const log: Recorded[] = [];
  page.on('request', async (req: Request) => {
    const entry: Recorded = {
      url: req.url(),
      method: req.method(),
      headers: req.headers(),
      postData: req.postData(),
      resourceType: req.resourceType(),
    };
    log.push(entry);
    try {
      entry.headers = await req.allHeaders();
    } catch {
      /* request may already be finished */
    }
  });
  return log;
}

/** Fails if any of `secrets` appears anywhere in recorded traffic (case-insensitive variants too). */
export function findLeaks(log: Recorded[], secrets: string[]): string[] {
  const needles = secrets.filter(Boolean).flatMap((s) => [s, s.toLowerCase(), encodeURIComponent(s)]);
  const leaks: string[] = [];
  for (const r of log) {
    const haystack = [r.url, decodeURIComponentSafe(r.url), JSON.stringify(r.headers), r.postData ?? ''].join('\n');
    for (const n of needles) if (haystack.includes(n)) leaks.push(`${n} in ${r.method} ${r.url}`);
  }
  return leaks;
}

function decodeURIComponentSafe(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

/** Collects CSP violations and uncaught errors. Call before page.goto. */
export async function watchForErrors(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
  });
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => {
      console.error(`CSP violation: ${e.violatedDirective} blocked ${e.blockedURI}`);
    });
  });
  return errors;
}

/** Mocks the HIBP range API (CORS included) and returns the list of intercepted requests. */
export async function mockHibp(page: Page, bodyFor: (prefix: string) => string, status = 200) {
  const calls: { url: string; method: string; headers: Record<string, string> }[] = [];
  await page.route('https://api.pwnedpasswords.com/**', async (route) => {
    const req = route.request();
    const cors = {
      'access-control-allow-origin': '*',
      'access-control-allow-headers': 'Add-Padding',
      'access-control-allow-methods': 'GET',
    };
    if (req.method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: cors });
      return;
    }
    calls.push({ url: req.url(), method: req.method(), headers: await req.allHeaders() });
    const prefix = req.url().split('/range/')[1] ?? '';
    await route.fulfill({ status, headers: { ...cors, 'content-type': 'text/plain' }, body: bodyFor(prefix) });
  });
  return calls;
}
