#!/usr/bin/env node
/**
 * Renders the Open Graph image and PNG icons into public/ using headless
 * Chromium (Playwright). Re-run after changing the logo or tagline:
 *   npm run images
 * Requires: npx playwright install chromium
 */
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const ROOT = resolve(import.meta.dirname, '..');
const PUBLIC = join(ROOT, 'public');
const font = (pkg, file) =>
  `data:font/woff2;base64,${readFileSync(join(ROOT, 'node_modules', '@fontsource-variable', pkg, 'files', file)).toString('base64')}`;

const FRAUNCES = font('fraunces', 'fraunces-latin-wght-normal.woff2');
const FRAUNCES_ITALIC = font('fraunces', 'fraunces-latin-wght-italic.woff2');
const INTER = font('inter', 'inter-latin-wght-normal.woff2');
const LOGO = readFileSync(join(PUBLIC, 'favicon.svg'), 'utf8');
const MARK = readFileSync(join(PUBLIC, 'logo-mark.svg'), 'utf8');

const base = `
  @font-face { font-family: Fraunces; src: url(${FRAUNCES}) format('woff2'); font-weight: 100 900; }
  @font-face { font-family: Fraunces; src: url(${FRAUNCES_ITALIC}) format('woff2'); font-weight: 100 900; font-style: italic; }
  @font-face { font-family: Inter; src: url(${INTER}) format('woff2'); font-weight: 100 900; }
  * { margin: 0; box-sizing: border-box; }
  html, body { background: #0D0D12; }
`;

const og = `<!doctype html><html><head><style>${base}
  body { width: 1200px; height: 630px; overflow: hidden; font-family: Inter; color: #F7F4FC;
    background: radial-gradient(60% 80% at 78% 30%, rgba(180,154,245,.22), transparent 70%), #0D0D12; }
  .wrap { position: absolute; inset: 0; padding: 84px 92px; display: flex; flex-direction: column; justify-content: space-between; }
  .word { display: flex; align-items: center; gap: 26px; font-family: Fraunces; font-size: 40px; font-weight: 500;
    text-transform: uppercase; letter-spacing: 0.08em; }
  .word svg { width: 205px; height: 80px; flex: none; }
  .word span { color: #B49AF5; }
  h1 { font-family: Fraunces; font-weight: 560; font-size: 78px; line-height: 1.04; letter-spacing: -0.025em; }
  h1 em { color: #B49AF5; font-weight: 460; }
  .chips { display: flex; gap: 14px; flex-wrap: wrap; }
  .chip { padding: 12px 22px; border-radius: 999px; border: 1.5px solid rgba(220,203,249,.25); background: rgba(28,25,36,.8);
    font-size: 24px; color: #DCCBF9; font-weight: 500; }
  .frame { position: absolute; inset: 28px; border: 1.5px solid rgba(220,203,249,.1); border-radius: 36px; }
</style></head><body><div class="frame"></div><div class="wrap">
  <div class="word">${MARK}<div>Lavender <span>Cipher</span></div></div>
  <h1>Stronger passwords.<br><em>Smarter security.</em></h1>
  <div class="chips"><div class="chip">Strength checker</div><div class="chip">Password &amp; passphrase generators</div><div class="chip">Breach checker</div><div class="chip">100% in your browser</div></div>
</div></body></html>`;

const icon = (size, padding = 0) => `<!doctype html><html><head><style>${base}
  html, body { background: transparent; }
  body { width: ${size}px; height: ${size}px; display: grid; place-items: center; }
  svg { width: ${size - padding * 2}px; height: ${size - padding * 2}px; }
</style></head><body>${LOGO}</body></html>`;

const appleIcon = `<!doctype html><html><head><style>${base}
  body { width: 180px; height: 180px; background: #1C1924; display: grid; place-items: center; }
  svg { width: 180px; height: 180px; }
</style></head><body>${LOGO}</body></html>`;

const jobs = [
  { file: 'og-image.png', html: og, width: 1200, height: 630, transparent: false },
  { file: 'favicon-32.png', html: icon(32), width: 32, height: 32, transparent: true },
  { file: 'logo-192.png', html: icon(192), width: 192, height: 192, transparent: true },
  { file: 'logo-512.png', html: icon(512), width: 512, height: 512, transparent: true },
  { file: 'apple-touch-icon.png', html: appleIcon, width: 180, height: 180, transparent: false },
];

const tmp = mkdtempSync(join(tmpdir(), 'lc-images-'));
const browser = await chromium.launch();
try {
  for (const job of jobs) {
    const page = await browser.newPage({ viewport: { width: job.width, height: job.height }, deviceScaleFactor: 1 });
    const htmlPath = join(tmp, `${job.file}.html`);
    writeFileSync(htmlPath, job.html);
    await page.goto(pathToFileURL(htmlPath).href);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: join(PUBLIC, job.file), omitBackground: job.transparent });
    await page.close();
    console.log('wrote public/' + job.file);
  }
} finally {
  await browser.close();
}
