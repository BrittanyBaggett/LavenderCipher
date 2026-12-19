// @ts-check
/**
 * Security header and Content Security Policy definitions.
 *
 * Plain JavaScript so it can be imported by astro.config.ts (which writes
 * dist/_headers for Cloudflare Pages), by BaseLayout (which adds a matching
 * <meta> CSP as defense in depth), by the local preview server, and by tests.
 *
 * Page "kinds":
 *  - "sensitive": handles passwords. No third-party anything. connect-src 'none'.
 *  - "breach":    sensitive + may contact the HIBP range API only.
 *  - "content":   informational pages (about, legal). Optional analytics only.
 *  - "article":   Learning Center pages. Optional analytics and, if enabled, ads.
 * With ads and analytics disabled (the default), every page except the breach
 * checker gets the same strict policy.
 */

/** @typedef {'sensitive' | 'breach' | 'content' | 'article'} PageKind */

export const HIBP_ORIGIN = 'https://api.pwnedpasswords.com';

/** Third-party origins needed only when Google AdSense is enabled. */
const ADSENSE = {
  script: [
    'https://pagead2.googlesyndication.com',
    'https://*.googlesyndication.com',
    'https://*.google.com',
    'https://*.adtrafficquality.google',
  ],
  frame: [
    'https://googleads.g.doubleclick.net',
    'https://tpc.googlesyndication.com',
    'https://*.google.com',
    'https://*.adtrafficquality.google',
  ],
  img: ['https:'],
  connect: ['https://*.google.com', 'https://*.googlesyndication.com', 'https://*.adtrafficquality.google'],
};

const CF_ANALYTICS = {
  script: ['https://static.cloudflareinsights.com'],
  connect: ['https://cloudflareinsights.com'],
};

/** @param {PageKind} kind */
export const isSensitiveKind = (kind) => kind === 'sensitive' || kind === 'breach';

/**
 * @param {PageKind} kind
 * @param {{ ads?: boolean, analytics?: boolean, forMeta?: boolean }} [opts]
 * @returns {string}
 */
export function buildCsp(kind, opts = {}) {
  const ads = kind === 'article' && !!opts.ads;
  const analytics = !isSensitiveKind(kind) && !!opts.analytics;

  const scriptSrc = ["'self'"];
  const styleSrc = ["'self'"];
  const imgSrc = ["'self'", 'data:'];
  let connectSrc = kind === 'breach' ? [HIBP_ORIGIN] : ["'none'"];
  let frameSrc = ["'none'"];

  if (ads) {
    scriptSrc.push(...ADSENSE.script);
    frameSrc = ADSENSE.frame;
    imgSrc.push(...ADSENSE.img);
    connectSrc = ["'self'", ...ADSENSE.connect];
    // AdSense injects inline styles into the page.
    styleSrc.push("'unsafe-inline'");
  }
  if (analytics) {
    scriptSrc.push(...CF_ANALYTICS.script);
    connectSrc = [...connectSrc.filter((v) => v !== "'none'"), ...CF_ANALYTICS.connect];
  }

  /** @type {Record<string, string[]>} */
  const d = {
    'default-src': ["'none'"],
    'script-src': scriptSrc,
    'style-src': styleSrc,
    'img-src': imgSrc,
    'font-src': ["'self'"],
    'connect-src': connectSrc,
    'manifest-src': ["'self'"],
    'base-uri': ["'none'"],
    'form-action': ["'none'"],
    'object-src': ["'none'"],
    'frame-src': frameSrc,
    'worker-src': ["'none'"],
    'frame-ancestors': ["'none'"],
    'upgrade-insecure-requests': [],
  };

  if (!ads) {
    // Trusted Types blocks DOM XSS sinks (innerHTML etc.). AdSense is not compatible with it.
    d['require-trusted-types-for'] = ["'script'"];
    d['trusted-types'] = ["'none'"];
  }

  if (opts.forMeta) {
    // Not supported in <meta> CSP; browsers would log warnings.
    delete d['frame-ancestors'];
  }

  return Object.entries(d)
    .map(([k, v]) => (v.length ? `${k} ${v.join(' ')}` : k))
    .join('; ');
}

/** Headers applied to every response. */
export const COMMON_HEADERS = {
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Origin-Agent-Cluster': '?1',
  'X-Permitted-Cross-Domain-Policies': 'none',
  'Permissions-Policy': [
    'accelerometer=()',
    'autoplay=()',
    'bluetooth=()',
    'browsing-topics=()',
    'camera=()',
    'clipboard-read=()',
    'clipboard-write=(self)',
    'display-capture=()',
    'encrypted-media=()',
    'fullscreen=()',
    'geolocation=()',
    'gyroscope=()',
    'hid=()',
    'idle-detection=()',
    'magnetometer=()',
    'microphone=()',
    'midi=()',
    'payment=()',
    'picture-in-picture=()',
    'publickey-credentials-get=()',
    'screen-wake-lock=()',
    'serial=()',
    'usb=()',
    'xr-spatial-tracking=()',
  ].join(', '),
};

/**
 * Caching. Every response includes `no-transform`, which tells Cloudflare (and
 * any other intermediary) not to modify it. In particular, Cloudflare doesn't
 * auto-inject its Web Analytics / RUM beacon (enabled by default on free
 * zones) into responses marked no-transform. Our optional analytics uses an
 * explicit script tag instead (see BaseLayout), never injection.
 */
export const DEFAULT_CACHE_CONTROL = 'public, max-age=0, must-revalidate, no-transform';
export const ASSET_CACHE_CONTROL = 'public, max-age=31536000, immutable, no-transform';

/**
 * Referrer policy. Password pages (and every page by default) send no Referer
 * at all. Cloudflare Web Analytics and AdSense reject reports without a
 * Referer header, so pages that load them use `strict-origin`: only the site's
 * origin (https://lavendercipher.com/) is sent, never the page path, and
 * nothing at all over plain HTTP.
 *
 * @param {PageKind} kind
 * @param {{ ads?: boolean, analytics?: boolean }} [opts]
 * @returns {'no-referrer' | 'strict-origin'}
 */
export function referrerPolicyFor(kind, opts = {}) {
  if (isSensitiveKind(kind)) return 'no-referrer';
  const thirdParty = !!opts.analytics || (kind === 'article' && !!opts.ads);
  return thirdParty ? 'strict-origin' : 'no-referrer';
}

/** Headers for HTML documents that may contain passwords in memory. */
export const SENSITIVE_PAGE_HEADERS = {
  'Cache-Control': 'no-store, no-transform',
};

/**
 * Builds a Cloudflare Pages `_headers` file.
 *
 * `/*` carries the strictest policy. Pages only get their own rule when they
 * need something different: sensitive pages (no-store caching), the breach
 * checker (HIBP connect-src), and, only if ads or analytics are enabled,
 * content pages. Learning Center pages share one `/learn/*` rule, which keeps
 * the file well under Cloudflare's 100-rule limit as articles are added.
 *
 * @param {{ path: string, kind: PageKind }[]} pages  Route paths with trailing slash, e.g. "/about/"
 * @param {{ ads?: boolean, analytics?: boolean }} opts
 */
export function buildHeadersFile(pages, opts = {}) {
  const defaultCsp = buildCsp('sensitive');
  const lines = [
    '# Generated at build time from src/config/security.mjs. Do not edit by hand.',
    '/*',
    ...Object.entries(COMMON_HEADERS).map(([k, v]) => `  ${k}: ${v}`),
    `  Content-Security-Policy: ${defaultCsp}`,
    `  Cache-Control: ${DEFAULT_CACHE_CONTROL}`,
    '',
    '/_astro/*',
    '  ! Cache-Control',
    `  Cache-Control: ${ASSET_CACHE_CONTROL}`,
    '',
  ];

  /** @param {string[]} paths @param {PageKind} kind */
  const addRule = (paths, kind) => {
    const csp = buildCsp(kind, opts);
    const sensitive = isSensitiveKind(kind);
    const referrer = referrerPolicyFor(kind, opts);
    for (const path of paths) {
      lines.push(path);
      if (csp !== defaultCsp) {
        lines.push('  ! Content-Security-Policy');
        lines.push(`  Content-Security-Policy: ${csp}`);
      }
      if (referrer !== COMMON_HEADERS['Referrer-Policy']) {
        lines.push('  ! Referrer-Policy');
        lines.push(`  Referrer-Policy: ${referrer}`);
      }
      if (sensitive) {
        for (const [k, v] of Object.entries(SENSITIVE_PAGE_HEADERS)) {
          lines.push(`  ! ${k}`);
          lines.push(`  ${k}: ${v}`);
        }
      }
      lines.push('');
    }
  };

  let learnRuleAdded = false;
  for (const page of pages) {
    const csp = buildCsp(page.kind, opts);
    const sensitive = isSensitiveKind(page.kind);
    if (!sensitive && csp === defaultCsp) continue;
    if (!sensitive && page.path.startsWith('/learn/')) {
      if (!learnRuleAdded) addRule(['/learn', '/learn/*'], 'article');
      learnRuleAdded = true;
      continue;
    }
    const variants = [...new Set(page.path === '/' ? ['/'] : [page.path, page.path.replace(/\/$/, '')])];
    addRule(variants, page.kind);
  }
  return lines.join('\n');
}
