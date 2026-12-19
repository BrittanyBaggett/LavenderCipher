import { describe, expect, it } from 'vitest';
import { buildCsp, buildHeadersFile, HIBP_ORIGIN, referrerPolicyFor } from '../../src/config/security.mjs';
import { headersFor, matches, parseHeaders } from '../../scripts/serve.mjs';

describe('Content Security Policy', () => {
  it('is strict on sensitive pages', () => {
    const csp = buildCsp('sensitive', { ads: true, analytics: true });
    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain("connect-src 'none'");
    expect(csp).toContain("require-trusted-types-for 'script'");
    expect(csp).not.toMatch(/google|cloudflareinsights|unsafe/);
  });

  it('allows only HIBP on the breach page', () => {
    const csp = buildCsp('breach', { ads: true, analytics: true });
    expect(csp).toContain(`connect-src ${HIBP_ORIGIN}`);
    expect(csp).not.toMatch(/google|cloudflareinsights|unsafe/);
  });

  it('allows ads only on article pages, and only when enabled', () => {
    expect(buildCsp('article')).toBe(buildCsp('sensitive'));
    expect(buildCsp('content', { ads: true })).not.toContain('googlesyndication');
    expect(buildCsp('article', { ads: true })).toContain('googlesyndication');
  });

  it('omits frame-ancestors from the meta version', () => {
    expect(buildCsp('sensitive', { forMeta: true })).not.toContain('frame-ancestors');
    expect(buildCsp('sensitive')).toContain("frame-ancestors 'none'");
  });
});

describe('referrer policy', () => {
  it('sends no Referer from password pages, ever', () => {
    for (const kind of ['sensitive', 'breach'] as const) {
      expect(referrerPolicyFor(kind, { ads: true, analytics: true })).toBe('no-referrer');
    }
  });

  it('sends only the origin from pages that load analytics or ads', () => {
    expect(referrerPolicyFor('content', { analytics: true })).toBe('strict-origin');
    expect(referrerPolicyFor('article', { ads: true })).toBe('strict-origin');
    expect(referrerPolicyFor('content', { ads: true })).toBe('no-referrer');
    expect(referrerPolicyFor('article')).toBe('no-referrer');
  });

  it('is written to _headers only where it differs from the default', () => {
    const rules = parseHeaders(
      buildHeadersFile([
        { path: '/', kind: 'sensitive' },
        { path: '/about/', kind: 'content' },
      ], { analytics: true }),
    );
    expect(headersFor(rules, '/')['Referrer-Policy']).toBe('no-referrer');
    expect(headersFor(rules, '/about/')['Referrer-Policy']).toBe('strict-origin');
  });
});

describe('_headers generation', () => {
  const pages = [
    { path: '/', kind: 'sensitive' as const },
    { path: '/password-breach-checker/', kind: 'breach' as const },
    { path: '/about/', kind: 'content' as const },
    { path: '/learn/', kind: 'article' as const },
    { path: '/learn/some-article/', kind: 'article' as const },
  ];

  it('produces the right CSP for each route, with no duplicated policies', () => {
    const rules = parseHeaders(buildHeadersFile(pages));
    expect(headersFor(rules, '/')['Content-Security-Policy']).toBe(buildCsp('sensitive'));
    expect(headersFor(rules, '/password-breach-checker/')['Content-Security-Policy']).toBe(buildCsp('breach'));
    expect(headersFor(rules, '/password-breach-checker')['Content-Security-Policy']).toBe(buildCsp('breach'));
    expect(headersFor(rules, '/about/')['Content-Security-Policy']).toBe(buildCsp('content'));
    expect(headersFor(rules, '/')['Cache-Control']).toBe('no-store, no-transform');
    expect(headersFor(rules, '/password-breach-checker')['Cache-Control']).toBe('no-store, no-transform');
    expect(headersFor(rules, '/about/')['Cache-Control']).toBe('public, max-age=0, must-revalidate, no-transform');
    expect(headersFor(rules, '/_astro/app.js')['Cache-Control']).toBe('public, max-age=31536000, immutable, no-transform');
  });

  it('uses a single /learn/* rule when ads are enabled', () => {
    const file = buildHeadersFile(pages, { ads: true });
    expect(file.match(/^\/learn\/\*$/gm)).toHaveLength(1);
    const rules = parseHeaders(file);
    expect(headersFor(rules, '/learn/some-article/')['Content-Security-Policy']).toBe(buildCsp('article', { ads: true }));
    expect(headersFor(rules, '/')['Content-Security-Policy']).toBe(buildCsp('sensitive'));
  });

  it('matches splat patterns', () => {
    expect(matches('/*', '/anything/here')).toBe(true);
    expect(matches('/learn/*', '/learn/')).toBe(true);
    expect(matches('/learn/*', '/learner')).toBe(false);
    expect(matches('/about/', '/about')).toBe(false);
  });
});
