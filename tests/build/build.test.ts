/**
 * Checks on the production build in dist/ (run `npm run build` first):
 * SEO metadata, structured data, sitemap, security posture of every page.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { parse } from 'node-html-parser';
import { describe, expect, it } from 'vitest';
import { buildCsp, referrerPolicyFor } from '../../src/config/security.mjs';
import { ANALYTICS, MONETIZATION } from '../../src/config/site';
import { parseHeaders, headersFor } from '../../scripts/serve.mjs';

const DIST = join(__dirname, '..', '..', 'dist');
const SITE = 'https://lavendercipher.com';

if (!existsSync(DIST)) throw new Error('dist/ not found. Run `npm run build` before `npm run test:build`.');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const files = walk(DIST);
const htmlFiles = files.filter((f) => f.endsWith('.html'));
const pages = htmlFiles.map((file) => {
  const rel = relative(DIST, file).split(sep).join('/');
  const route = rel === 'index.html' ? '/' : rel.endsWith('/index.html') ? `/${rel.slice(0, -10)}` : `/${rel}`;
  const html = readFileSync(file, 'utf8');
  return { file, route, html, doc: parse(html) };
});
const indexable = pages.filter((p) => !p.doc.querySelector('meta[name="robots"]')?.getAttribute('content')?.includes('noindex'));
const kindOf = (p: (typeof pages)[number]) => p.doc.querySelector('meta[name="lc-page-kind"]')?.getAttribute('content');
const isSensitive = (p: (typeof pages)[number]) => ['sensitive', 'breach'].includes(kindOf(p) ?? '');
const ANALYTICS_ON = Boolean(ANALYTICS.cloudflareBeaconToken);
const ADS_ON = MONETIZATION.ads.enabled && Boolean(MONETIZATION.ads.adsenseClientId);
const CSP_OPTS = { ads: ADS_ON, analytics: ANALYTICS_ON };

describe('pages', () => {
  it('builds every required page', () => {
    const routes = pages.map((p) => p.route);
    for (const r of [
      '/',
      '/password-strength-checker/',
      '/random-password-generator/',
      '/memorable-password-generator/',
      '/passphrase-generator/',
      '/password-breach-checker/',
      '/learn/',
      '/about/',
      '/security/',
      '/privacy/',
      '/terms/',
      '/affiliate-disclosure/',
      '/contact/',
      '/404.html',
    ]) {
      expect(routes).toContain(r);
    }
    expect(routes.filter((r) => r.startsWith('/learn/') && r !== '/learn/').length).toBeGreaterThanOrEqual(9);
  });

  it('builds articles whose publish date has arrived and holds back scheduled ones', () => {
    const dir = join(__dirname, '..', '..', 'src', 'content', 'learn');
    const routes = new Set(pages.map((p) => p.route));
    const sitemap = readFileSync(join(DIST, 'sitemap-0.xml'), 'utf8');
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.md'))) {
      const date = readFileSync(join(dir, file), 'utf8').match(/^published:\s*(\S+)/m)![1]!;
      const route = `/learn/${file.replace(/\.md$/, '')}/`;
      if (new Date(date).getTime() <= Date.now()) {
        expect(routes.has(route), `${route} should be published`).toBe(true);
      } else {
        expect(routes.has(route), `${route} is scheduled for ${date}`).toBe(false);
        expect(sitemap, route).not.toContain(route);
        for (const p of pages) expect(p.html, `${p.route} links to scheduled ${route}`).not.toContain(`href="${route}"`);
      }
    }
  });

  it('every page declares a security kind', () => {
    for (const p of pages) expect(['sensitive', 'breach', 'content', 'article'], p.route).toContain(kindOf(p));
  });

  it('tool pages are marked sensitive', () => {
    for (const r of ['/', '/password-strength-checker/', '/random-password-generator/', '/memorable-password-generator/', '/passphrase-generator/']) {
      expect(kindOf(pages.find((p) => p.route === r)!)).toBe('sensitive');
    }
    expect(kindOf(pages.find((p) => p.route === '/password-breach-checker/')!)).toBe('breach');
  });
});

describe('SEO', () => {
  it('has unique titles and descriptions of sensible length', () => {
    const titles = indexable.map((p) => p.doc.querySelector('title')?.text ?? '');
    const descs = indexable.map((p) => p.doc.querySelector('meta[name="description"]')?.getAttribute('content') ?? '');
    expect(new Set(titles).size).toBe(titles.length);
    expect(new Set(descs).size).toBe(descs.length);
    for (const [i, t] of titles.entries()) {
      expect(t.length, indexable[i]!.route).toBeGreaterThan(10);
      expect(t.length, `${indexable[i]!.route}: "${t}"`).toBeLessThanOrEqual(75);
    }
    for (const [i, d] of descs.entries()) {
      expect(d.length, indexable[i]!.route).toBeGreaterThanOrEqual(70);
      expect(d.length, `${indexable[i]!.route}: ${d}`).toBeLessThanOrEqual(160);
    }
  });

  it('has a correct canonical URL and Open Graph tags on every page', () => {
    for (const p of indexable) {
      const canonical = p.doc.querySelector('link[rel="canonical"]')?.getAttribute('href');
      expect(canonical, p.route).toBe(`${SITE}${p.route}`);
      expect(p.doc.querySelector('meta[property="og:title"]'), p.route).toBeTruthy();
      expect(p.doc.querySelector('meta[property="og:url"]')?.getAttribute('content')).toBe(canonical);
      expect(p.doc.querySelector('meta[property="og:image"]')?.getAttribute('content')).toMatch(/^https:\/\//);
    }
  });

  it('has exactly one h1 per page and lang="en"', () => {
    for (const p of pages) {
      expect(p.doc.querySelectorAll('h1').length, p.route).toBe(1);
      expect(p.doc.querySelector('html')?.getAttribute('lang')).toBe('en');
    }
  });

  it('has valid JSON-LD on every indexable page', () => {
    for (const p of indexable) {
      const blocks = p.doc.querySelectorAll('script[type="application/ld+json"]');
      expect(blocks.length, p.route).toBeGreaterThan(0);
      for (const b of blocks) {
        const data = JSON.parse(b.textContent);
        expect(data['@context']).toBe('https://schema.org');
      }
    }
  });

  it('includes tool and article structured data', () => {
    const tool = pages.find((p) => p.route === '/random-password-generator/')!;
    expect(tool.html).toContain('"@type":"WebApplication"');
    expect(tool.html).toContain('"@type":"FAQPage"');
    const article = pages.find((p) => p.route === '/learn/how-password-cracking-works/')!;
    expect(article.html).toContain('"@type":"Article"');
    expect(article.html).toContain('"@type":"BreadcrumbList"');
  });

  it('has a sitemap listing indexable pages (and not the 404)', () => {
    const index = readFileSync(join(DIST, 'sitemap-index.xml'), 'utf8');
    expect(index).toContain(`${SITE}/sitemap-0.xml`);
    const sitemap = readFileSync(join(DIST, 'sitemap-0.xml'), 'utf8');
    for (const p of indexable) expect(sitemap, p.route).toContain(`<loc>${SITE}${p.route}</loc>`);
    expect(sitemap).not.toContain('404');
  });

  it('has the Bing verification tag on the homepage only', () => {
    const home = pages.find((p) => p.route === '/')!;
    expect(home.doc.querySelector('meta[name="msvalidate.01"]')?.getAttribute('content')).toBe(
      'E370A41F15E410D83991A91625FA6BD8',
    );
    for (const p of pages.filter((pg) => pg.route !== '/')) {
      expect(p.doc.querySelector('meta[name="msvalidate.01"]'), p.route).toBeNull();
    }
  });

  it('verifies AdSense with a meta tag and ads.txt, never the ad script, while ads are off', () => {
    const home = pages.find((p) => p.route === '/')!;
    expect(home.doc.querySelector('meta[name="google-adsense-account"]')?.getAttribute('content')).toBe(
      'ca-pub-4574249324540106',
    );
    for (const p of pages) expect(p.html, p.route).not.toContain('adsbygoogle.js');
    expect(readFileSync(join(DIST, 'ads.txt'), 'utf8').trim()).toBe(
      'google.com, pub-4574249324540106, DIRECT, f08c47fec0942fa0',
    );
  });

  it('has the Impact verification tag (value attribute) on the homepage only', () => {
    const home = pages.find((p) => p.route === '/')!;
    expect(home.doc.querySelector('meta[name="impact-site-verification"]')?.getAttribute('value')).toBe(
      'd67ce82d-f6dd-4db2-9a61-83f9763ee1c3',
    );
    for (const p of pages.filter((pg) => pg.route !== '/')) {
      expect(p.doc.querySelector('meta[name="impact-site-verification"]'), p.route).toBeNull();
    }
  });

  it('has robots.txt pointing to the sitemap', () => {
    const robots = readFileSync(join(DIST, 'robots.txt'), 'utf8');
    expect(robots).toContain(`Sitemap: ${SITE}/sitemap-index.xml`);
  });

  it('internal links point to pages that exist', () => {
    const routes = new Set(pages.map((p) => p.route));
    const staticFiles = new Set(files.map((f) => `/${relative(DIST, f).split(sep).join('/')}`));
    for (const p of pages) {
      for (const a of p.doc.querySelectorAll('a[href^="/"]')) {
        const href = a.getAttribute('href')!.split('#')[0]!;
        expect(routes.has(href) || staticFiles.has(href), `${p.route} → ${href}`).toBe(true);
      }
    }
  });
});

describe('security posture', () => {
  it('has no inline scripts (except JSON-LD) or inline styles', () => {
    for (const p of pages) {
      for (const s of p.doc.querySelectorAll('script')) {
        if (s.getAttribute('type') === 'application/ld+json') continue;
        expect(s.textContent.trim(), `inline script in ${p.route}`).toBe('');
        const src = s.getAttribute('src') ?? '';
        if (isSensitive(p) || !ANALYTICS_ON) expect(src, p.route).toMatch(/^\/_astro\//);
        else expect(src, p.route).toMatch(/^(\/_astro\/|https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js$)/);
      }
      expect(p.doc.querySelectorAll('style').length, `<style> in ${p.route}`).toBe(0);
      expect(p.doc.querySelectorAll('[style]').length, `style attribute in ${p.route}`).toBe(0);
      expect(p.doc.querySelectorAll('[onclick],[onload],[onerror],[oninput]').length, p.route).toBe(0);
    }
  });

  it('loads nothing from third-party origins (except opt-in analytics on informational pages)', () => {
    for (const p of pages) {
      for (const el of p.doc.querySelectorAll('script[src], link[href], img[src], iframe')) {
        const url = el.getAttribute('src') ?? el.getAttribute('href') ?? '';
        if (el.tagName === 'LINK' && el.getAttribute('rel') === 'canonical') continue;
        const analytics = url === 'https://static.cloudflareinsights.com/beacon.min.js';
        const ok = url.startsWith('/') || url.startsWith('data:') || (analytics && ANALYTICS_ON && !isSensitive(p));
        expect(ok, `${p.route}: ${url}`).toBe(true);
      }
    }
  });

  it('loads analytics on every informational page when it is configured', () => {
    for (const p of indexable.filter((pg) => !isSensitive(pg))) {
      expect(p.html.includes('static.cloudflareinsights.com/beacon.min.js'), p.route).toBe(ANALYTICS_ON);
    }
    // Never on noindex pages (the 404), which Cloudflare serves under the strict default policy.
    for (const p of pages.filter((pg) => !indexable.includes(pg))) expect(p.html, p.route).not.toContain('beacon.min.js');
  });

  it('contains no ad or analytics code on sensitive pages', () => {
    for (const p of pages.filter((pg) => ['sensitive', 'breach'].includes(kindOf(pg) ?? ''))) {
      expect(p.html, p.route).not.toMatch(/adsbygoogle|googlesyndication|cloudflareinsights|gtag|google-analytics/);
    }
  });

  it('meta CSP matches the page kind', () => {
    for (const p of pages) {
      const meta = p.doc.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute('content');
      expect(meta, p.route).toBe(buildCsp(kindOf(p) as never, { ...CSP_OPTS, forMeta: true }));
      const referrer = p.doc.querySelector('meta[name="referrer"]')?.getAttribute('content');
      expect(referrer, p.route).toBe(referrerPolicyFor(kindOf(p) as never, CSP_OPTS));
    }
  });

  it('CSP meta is the first element after charset', () => {
    for (const p of pages) {
      const head = p.doc.querySelector('head')!;
      const children = head.childNodes.filter((n) => n.nodeType === 1) as unknown as { rawTagName: string; getAttribute: (k: string) => string }[];
      expect(children[0]!.getAttribute('charset')).toBe('utf-8');
      expect(children[1]!.getAttribute('http-equiv')).toBe('Content-Security-Policy');
    }
  });

  it('generates a _headers file with the right policy for every page', () => {
    const rules = parseHeaders(readFileSync(join(DIST, '_headers'), 'utf8'));
    expect(rules.length).toBeLessThan(100); // Cloudflare Pages limit
    for (const p of pages.filter((pg) => pg.route.endsWith('/'))) {
      const h = headersFor(rules, p.route);
      const kind = kindOf(p) as 'sensitive' | 'breach' | 'content' | 'article';
      expect(h['Content-Security-Policy'], p.route).toBe(buildCsp(kind, CSP_OPTS));
      expect(h['Referrer-Policy'], p.route).toBe(referrerPolicyFor(kind, CSP_OPTS));
      if (kind === 'sensitive' || kind === 'breach') expect(h['Referrer-Policy'], p.route).toBe('no-referrer');
      expect(h['Strict-Transport-Security']).toBeTruthy();
      // Every HTML response is no-transform, so Cloudflare can't inject scripts into it.
      expect(h['Cache-Control'], p.route).toContain('no-transform');
      if (kind === 'sensitive' || kind === 'breach') expect(h['Cache-Control'], p.route).toBe('no-store, no-transform');
    }
  });

  it('bundles the strength estimator as a separate lazily loaded chunk', () => {
    const js = files.filter((f) => f.endsWith('.js'));
    const withDict = js.filter((f) => readFileSync(f, 'utf8').includes('zxcvbn'));
    expect(withDict.length).toBeGreaterThan(0);
    // The homepage entry script must not inline the dictionaries.
    const home = pages.find((p) => p.route === '/')!;
    const entries = home.doc.querySelectorAll('script[src]').map((s) => join(DIST, s.getAttribute('src')!));
    for (const e of entries) expect(statSync(e).size, e).toBeLessThan(150_000);
  });

  it('never references Math.random in shipped JavaScript from our code', () => {
    // Third-party code may mention Math.random (e.g. unused helpers), but none of
    // our generator modules can: they are covered by tests/unit/no-math-random.
    const ours = files.filter((f) => f.endsWith('.js') && /(randomGenerator|passphraseGenerator|memorableGenerator)/.test(f));
    for (const f of ours) expect(readFileSync(f, 'utf8')).not.toContain('Math.random');
  });

  it('serves security.txt', () => {
    const txt = readFileSync(join(DIST, '.well-known', 'security.txt'), 'utf8');
    expect(txt).toMatch(/^Contact: mailto:/m);
    const expires = new Date(txt.match(/^Expires: (.+)$/m)![1]!);
    expect(expires.getTime()).toBeGreaterThan(Date.now());
  });
});
