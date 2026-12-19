# LavenderCipher

**Stronger passwords. Smarter security.**

LavenderCipher is a free, privacy-first password security website: a pattern-aware strength checker, three password generators, a k-anonymity breach checker, and a learning center. It is a fully static site. Every password operation runs in the visitor's browser, there is no backend, and passwords are never collected, stored, logged or transmitted.

- **Production URL:** https://lavendercipher.com
- **Hosting:** Cloudflare Pages (static)
- **Stack:** Astro 7 · TypeScript · hand-written CSS · zxcvbn-ts · Web Crypto API
- **Tests:** Vitest (unit + build output) · Playwright (end-to-end, leak tests, headers, accessibility, mobile)

---

## Contents

1. [Features](#features)
2. [Quick start](#quick-start)
3. [Scripts](#scripts)
4. [Project structure](#project-structure)
5. [Architecture](#architecture)
6. [Security and privacy controls](#security-and-privacy-controls)
7. [Testing](#testing)
8. [Deployment (Cloudflare Pages)](#deployment-cloudflare-pages)
9. [Configuration: monetization and analytics](#configuration-monetization-and-analytics)
10. [Extending the site](#extending-the-site)
11. [Known limitations and security notes](#known-limitations-and-security-notes)
12. [Pre-launch checklist](#pre-launch-checklist)
13. [Licenses and attribution](#licenses-and-attribution)

---

## Features

| Tool | Route | Highlights |
| --- | --- | --- |
| Password Strength Checker | `/password-strength-checker/` | zxcvbn-ts pattern matching, 5 ratings, personalized weaknesses and recommendations, crack-time table for 4 attack scenarios, show/hide and clear |
| Random Password Generator | `/random-password-generator/` | 8–128 chars (default 20), character classes, custom/ambiguous exclusions, 1–20 passwords, exact entropy, live strength, copy and regenerate |
| Memorable Password Generator | `/memorable-password-generator/` | 5 unique suggestions, optional inspiration (counted as 0 bits), random words, numbers, symbols, capitalization and separators, pattern check that rejects anything below Strong, per-item copy and replace |
| Passphrase Generator | `/passphrase-generator/` | EFF Large Wordlist (7,776 words), 3–12 words, custom separators, capitalization, number and symbol options, entropy from the generation method |
| Password Breach Checker | `/password-breach-checker/` | HIBP Pwned Passwords range API, local SHA-1, 5-char prefix only, `Add-Padding`, explicit button only, occurrence count, honest "not found" messaging |

Content pages: Home, Learning Center (9 articles), About, Security & Methodology, Privacy Policy, Terms of Use, Affiliate Disclosure, Contact, 404.

---

## Quick start

Requirements: **Node.js 22.23.4 or newer** (Astro 7 enforces this; `.node-version` pins 22.23.5) and npm.

```powershell
npm install
```

```powershell
npm run dev
```

Open http://localhost:4321. The dev server highlights claims flagged for fact-checking. Production builds don't.

To preview the production build with the real security headers applied:

```powershell
npm run build
```

```powershell
npm run preview
```

---

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Astro dev server with hot reload |
| `npm run build` | Static production build to `dist/`, including `dist/_headers` and the sitemap |
| `npm run preview` | Serves `dist/` locally **with `_headers` applied** (`scripts/serve.mjs`) |
| `npm run typecheck` | `astro check` (TypeScript + Astro diagnostics) |
| `npm test` | Unit tests (generators, randomness, entropy, strength analysis, HIBP logic, security config, source-code safety rules) |
| `npm run test:build` | Checks on the built `dist/` (SEO, structured data, sitemap, inline-script ban, CSP per page, `_headers`) |
| `npm run test:e2e` | Playwright browser tests against `dist/` (leak tests, headers, tools, accessibility, mobile) |
| `npm run test:all` | Everything above, in order |
| `npm run verify:list` | Regenerates `VERIFY.md`, the list of claims to fact-check before launch |
| `npm run images` | Re-renders `public/og-image.png` and PNG icons from the logo (needs Playwright Chromium) |

First-time e2e setup: `npx playwright install chromium`.

---

## Project structure

```
├── astro.config.ts              Site config, sitemap, security-headers integration
├── integrations/
│   └── security-headers.mjs     Writes dist/_headers from each page's declared security "kind"
├── public/                      Static files (favicon, OG image, robots.txt, security.txt, manifest)
├── scripts/
│   ├── serve.mjs                Local preview server that applies _headers (also used by tests)
│   ├── make-images.mjs          Renders OG image and icons
│   └── list-verify.mjs          Builds VERIFY.md
├── src/
│   ├── config/
│   │   ├── site.ts              Domain, contact, nav, monetization/analytics switches (all OFF)
│   │   └── security.mjs         CSP builder, security headers, _headers generator
│   ├── content/learn/*.md       Learning Center articles (content collection)
│   ├── content.config.ts        Article schema (references, categories, sponsor disclosure)
│   ├── data/eff_large_wordlist.txt   Unmodified EFF wordlist (SHA-256 pinned in tests)
│   ├── layouts/
│   │   ├── BaseLayout.astro     <head>, SEO, JSON-LD, per-page meta CSP, header/footer
│   │   ├── ToolLayout.astro     Shared shell for every tool page (always "sensitive")
│   │   └── InfoLayout.astro     Informational and legal pages
│   ├── components/              Reusable UI (PasswordField, StrengthMeter, tool components, AdSlot, …)
│   ├── lib/                     Framework-free logic (unit-tested in Node)
│   │   ├── crypto/random.ts     CSPRNG helpers: rejection sampling, pick, shuffle
│   │   ├── generators/          random.ts, passphrase.ts, memorable.ts, charsets.ts
│   │   ├── strength/            estimator.ts (lazy zxcvbn-ts), analyze.ts, crackTime.ts
│   │   ├── breach/hibp.ts       k-anonymity breach check
│   │   ├── entropy.ts           Exact entropy math (BigInt inclusion–exclusion)
│   │   ├── wordlist.ts          EFF wordlist loader
│   │   ├── ui/                  DOM helpers (textContent only), icons, clipboard, strength rendering
│   │   └── seo.ts               JSON-LD builders
│   ├── scripts/                 Small per-tool controllers that wire lib/ to the DOM
│   ├── styles/                  global.css (design tokens), tools.css (runtime-rendered tool UI)
│   └── pages/                   Routes (file-based)
└── tests/
    ├── unit/                    Vitest unit tests
    ├── build/                   Vitest checks against dist/
    └── e2e/                     Playwright tests
```

---

## Architecture

- **Static site (SSG).** Astro renders every page to HTML at build time. Pages ship no JavaScript unless they contain a tool.
- **Framework-free tools.** Logic lives in `src/lib/` as plain TypeScript with no DOM access, so it's unit-testable. Thin controllers in `src/scripts/` bind it to markup rendered by `src/components/`.
- **Lazy strength estimator.** zxcvbn-ts and its dictionaries (≈680 KB brotli) load in a separate chunk after first paint, during idle time. Generators show entropy immediately and add the strength rating once the estimator loads. The chunk is fingerprinted and cached as immutable.
- **One source of truth for security.** Each page passes a `kind` to `BaseLayout` (`sensitive`, `breach`, `content` or `article`). That kind drives the `<meta>` CSP, whether ads or analytics may render, and (via the integration) the HTTP headers in `dist/_headers`. The build fails if any page lacks a kind.
- **Design system.** Tokens on `:root` in `global.css` (brand palette, type scale, spacing, motion), with self-hosted fonts (Inter, Fraunces, JetBrains Mono). Dark theme only. Respects `prefers-reduced-motion` and `forced-colors`.

---

## Security and privacy controls

| Control | Implementation |
| --- | --- |
| Local processing | All generation and analysis in-browser; no server code exists |
| Secure randomness | `crypto.getRandomValues` + rejection sampling (`src/lib/crypto/random.ts`); `Math.random` banned by test |
| Unbiased class requirement | Whole-password rejection sampling, not insert-and-shuffle |
| Breach check | SHA-1 via `crypto.subtle`, 5-char prefix only, `Add-Padding: true`, `credentials: 'omit'`, `referrerPolicy: 'no-referrer'`, `cache: 'no-store'`, 10 s timeout, explicit user action only |
| CSP | `default-src 'none'`; `script-src 'self'`; `style-src 'self'`; `connect-src 'none'` (breach page: HIBP only); `frame-ancestors 'none'`; `require-trusted-types-for 'script'`; no inline scripts or styles anywhere (enforced by build test) |
| Headers | HSTS (2y, preload), nosniff, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer` (password pages; analytics pages use `strict-origin`, which Cloudflare's collector requires), COOP/CORP, `Permissions-Policy` (everything off except `clipboard-write=(self)`), `Cache-Control: no-store` on password pages, and `no-transform` on every response so the CDN can't inject or rewrite anything |
| No persistence | No cookies, localStorage, sessionStorage, IndexedDB, URL params or history writes (source scan + browser test); fields wiped on `pagehide` |
| Input hardening | No `<form>`; `autocomplete="off"`, `spellcheck="false"`, autocorrect and autocapitalize off, password-manager ignore hints |
| XSS hardening | All runtime text via `textContent`; `innerHTML`, `eval` and similar banned by test; Trusted Types enforced |
| Third parties | None on password pages. All dependencies, fonts and wordlists bundled locally |
| Ads/analytics isolation | Off by default; even when enabled, only on article/content pages; CSP on tool pages would block them regardless |
| Disclosure | `/security/` documents methodology, controls and limitations; `/.well-known/security.txt` for reports |

---

## Testing

```powershell
npm run test:all
```

What's covered:

- **Leak tests** (`tests/e2e/no-leak.spec.ts`): types a canary password into every password field on every tool page and records all network traffic (URLs, headers, bodies). Asserts the plaintext, the full SHA-1 and the 35-char suffix never appear anywhere; only same-origin static chunks load while typing; the HIBP API is never called before the button is pressed; and nothing lands in storage, cookies, IndexedDB, the URL or the title. Also checks generated passwords never leave the page, the breach request is exactly `GET /range/<5 chars>` with `Add-Padding` and no cookie or referer, and fields are wiped after navigating away and back.
- **Security headers and CSP** (`security.spec.ts`): headers on every route, one CSP per response, breach-only `connect-src`, no CSP violations or console errors while using each tool, no inline or third-party scripts, 404 handling.
- **Tool functionality** (`tools.spec.ts`): ratings and explanations, show/hide and clear, every generator option, copy, multi-password output, inspiration and per-item replace, passphrase options, breach found / not found / padding / error states.
- **Accessibility** (`a11y.spec.ts`): axe-core (WCAG 2.2 AA tags) on every page, with no serious or critical violations allowed; keyboard paths (skip link, field controls, dropdown + Escape).
- **Mobile** (`responsive.spec.ts`, Pixel 7 profile): no horizontal overflow on any page (including with a long password typed), mobile menu, homepage checker visible near the top.
- **Unit** (`tests/unit/`): rejection sampling (forced-bias test plus chi-square uniformity), generators, exact entropy, strength mapping and pattern detection, crack-time math, HIBP parsing, padding and errors, wordlist checksum, CSP/headers generation, source-code rules.
- **Build output** (`tests/build/`): unique titles and descriptions, canonicals, OG tags, one `<h1>`, valid JSON-LD, sitemap coverage, internal links resolve, no inline code, CSP meta per kind, `_headers` correctness and rule count (< 100), estimator chunk split, `security.txt` not expired.

Breach tests mock the HIBP API, so the suite runs offline. The real API was also exercised manually during development.

---

## Deployment (Cloudflare Pages)

### 1. Put the code in a Git repository

Push this project to GitHub or GitLab (`dist/` and `node_modules/` are git-ignored).

### 2. Create the Pages project

1. Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git** → select the repository.
2. Build settings:
   - **Framework preset:** Astro
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. **Environment variables** (Production and Preview): `NODE_VERSION` = `22.23.5`. (`.node-version` is also present; the variable makes it explicit.)
4. Save and deploy.

Optionally run tests in CI before deploying (for example, a GitHub Actions workflow running `npm ci && npx playwright install --with-deps chromium && npm run test:all`).

### 3. Connect the domain

Pages project → **Custom domains** → add `lavendercipher.com` (and `www.lavendercipher.com`, then add a redirect rule from `www` to the apex). If the domain's DNS is on Cloudflare, records are created automatically.

### 4. Cloudflare settings to review

- **SSL/TLS:** Full (strict). Enable **Always Use HTTPS**.
- **Web Analytics / Real User Measurements:** free zones get Cloudflare's RUM beacon injected automatically, and the dashboard doesn't always offer a switch to turn it off. The site sends `Cache-Control: …, no-transform` on every response, which Cloudflare honors by not injecting. Also turn off Web Analytics in the Pages project (**Metrics** tab) if it's on. If you want analytics, use the opt-in config below, which never loads on password pages.
- **Rocket Loader, Email Obfuscation, Zaraz and other HTML-rewriting features: OFF.** They inject inline scripts that the CSP blocks.
- **Bot Fight Mode / challenge pages** may inject scripts on challenged requests. Test after enabling.

### 5. Verifying security headers

After deploying:

```powershell
curl.exe -sI https://lavendercipher.com/password-breach-checker/
```

Confirm `content-security-policy` contains `connect-src https://api.pwnedpasswords.com` (and only one policy), and that `/password-strength-checker/` has `connect-src 'none'` and `cache-control: no-store, no-transform`. Then check https://securityheaders.com and https://observatory.mozilla.org.

### 6. HSTS preload (optional, long-term commitment)

The header already includes `preload`. Once you're sure every subdomain will be HTTPS forever, submit the domain at https://hstspreload.org. Removal is slow, so don't submit until you're certain.

### Other static hosts

`dist/` is plain static files. On Netlify the generated `_headers` file works as-is. On other hosts, translate the rules from `src/config/security.mjs`. GitHub Pages can't set headers, so you'd keep only the meta CSP (no `frame-ancestors` or HSTS). That isn't recommended.

---

## Configuration: monetization and analytics

Current settings in `src/config/site.ts` (ads and affiliates off; analytics on for informational pages):

```ts
MONETIZATION.ads = { enabled: false, adsenseClientId: 'ca-pub-4574249324540106', slots: { 'article-inline': '', 'article-end': '' } }
MONETIZATION.affiliates = { enabled: false, partners: [] }
ANALYTICS.cloudflareBeaconToken = 'eecc1106bc35410cb6f70f27984a95e3'
```

- **AdSense:** set `enabled: true`, your `ca-pub-…` client ID and slot IDs. Ads render only on Learning Center pages (`kind="article"`) via `<AdSlot>`. The CSP is relaxed for Google ad origins on `/learn/*` only (and Trusted Types are turned off there, because AdSense is incompatible). **Before enabling:** add a consent-management platform for EEA/UK visitors, update the Privacy Policy (it already switches its wording automatically), and add `public/ads.txt`.
- **Affiliates:** add partners (`name`, `url`, `blurb`, `highlights`) and set `enabled: true`. `<AffiliateCard>` shows a disclosure and uses `rel="sponsored noopener"`.
- **Sponsored articles:** add `sponsor: { name, url }` to an article's front matter to show a disclosure banner.
- **Analytics:** Cloudflare Web Analytics, via an explicit script tag on informational and Learning Center pages only (not password pages, not the 404). Those pages' CSP allows `static.cloudflareinsights.com` (script) and `cloudflareinsights.com` (reports). Keep Web Analytics **disabled** in the Pages project's **Metrics** tab: that setting injects the beacon into every page at deploy time, including password pages, where the CSP blocks it. Browser tests stub the beacon so test runs don't send page views. Clear the token to turn analytics off; the Privacy Policy and methodology page update their wording automatically.

Rebuild after any change. `_headers` and the meta CSP update automatically, and the tests verify tool pages stay clean.

---

## Extending the site

**Add an article:** create `src/content/learn/my-topic.md` with front matter matching `src/content.config.ts` (title, description 70–160 chars, category, published date, references). It appears in the Learning Center, the sitemap and related-article lists automatically. Wrap anything that needs fact-checking in `<span class="verify" data-verify="what to check">claim</span>` and run `npm run verify:list`.

**Schedule an article:** give it a future `published:` date. Production builds leave it out (page, lists, sitemap) until a build runs on or after that date. The dev server shows every article so you can preview drafts. Don't link to a scheduled article from one that publishes earlier; `npm run test:build` fails if you do. The workflow `.github/workflows/scheduled-publish.yml` rebuilds the live site daily at 14:00 UTC by calling the Cloudflare deploy hook. One-time setup: in the GitHub repo, go to **Settings → Secrets and variables → Actions → New repository secret**, name it `CF_PAGES_DEPLOY_HOOK`, and paste the deploy hook URL. GitHub pauses scheduled workflows after 60 days with no pushes; any push or a manual **Run workflow** re-enables it.

**Add a tool:**

1. Put pure logic in `src/lib/<area>/` and unit-test it in `tests/unit/`.
2. Create a component in `src/components/` (markup with `data-*` hooks) and a controller in `src/scripts/`. Render text only with `textContent` / `h()` from `lib/ui/dom.ts`.
3. Create a page with `ToolLayout` (always sensitive). If it needs the network, add a new page kind and CSP in `src/config/security.mjs`, and add leak tests.
4. Add it to `TOOLS` in `src/config/site.ts` (nav, footer, home, cross-links) and to `SENSITIVE_PAGES` in `tests/e2e/helpers.ts`.

---

## Known limitations and security notes

- **The user's device must be trustworthy.** Malware, malicious extensions or shoulder-surfing can see anything typed into any website.
- **JavaScript can't securely erase memory.** Values are cleared and dereferenced, but the browser may retain copies until garbage collection.
- **Clipboard.** Copied passwords stay on the system clipboard (and any clipboard history or sync) until replaced. The site doesn't auto-clear, because that could erase unrelated content.
- **Strength estimation is a model.** zxcvbn-ts uses English-centric dictionaries and can't know personal context, famous phrases outside its lists, or targeted information. Words in other languages may be overestimated.
- **Crack-time rates are order-of-magnitude illustrations** (100/h, 10/s, 10⁴/s, 10¹¹/s). See `VERIFY.md`.
- **Breach data is incomplete.** "Not found" is explicitly not presented as safe. The breach check reveals the requester's IP and a 5-char prefix to HIBP/Cloudflare, which is disclosed on the page and in the Privacy Policy.
- **SHA-1** is used only because HIBP indexes by it. Only 5 hex characters leave the device.
- **Memorable generator entropy** is approximate and slightly conservative (style choice not counted). The quality filter removes a tiny fraction of outputs, so true entropy is marginally lower than shown.
- **Estimator size.** ≈680 KB brotli loaded lazily on tool pages. A future optimization could ship trimmed dictionaries (for example, the top 20k surnames) built at compile time.
- **Header emulation.** `scripts/serve.mjs` emulates the Cloudflare `_headers` behavior the site relies on (splats, `!` detach). Always verify live headers after the first deploy.
- **Supply chain.** Dependencies come from npm. Keep them updated (`npm audit`), and review `package-lock.json` changes. The EFF wordlist is checksum-pinned.
- **Legal pages** have been reviewed (governing law: Washington). Have them reviewed again after any material change, such as enabling ads or analytics.

---

## Pre-launch checklist

Run `npm run verify:list` and work through `VERIFY.md`. It lists every flagged claim plus the standing items: reference URL checks, live header verification, `security.txt` renewal, and the AdSense consent requirement.

---

## Licenses and attribution

- **EFF Large Wordlist:** © Electronic Frontier Foundation, [CC BY 3.0 US](https://creativecommons.org/licenses/by/3.0/us/). Attribution is shown in the site footer and on `/security/`.
- **zxcvbn-ts:** MIT.
- **Astro:** MIT.
- **Fonts:** Inter, Fraunces and JetBrains Mono, SIL Open Font License 1.1 (self-hosted via Fontsource).
- **Breach data:** [Have I Been Pwned](https://haveibeenpwned.com/Passwords) Pwned Passwords (not affiliated).
- Site code, design, logo and original content © LavenderCipher.
