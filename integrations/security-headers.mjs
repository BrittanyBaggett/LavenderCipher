// @ts-check
/**
 * Astro integration: after the build, reads each page's declared security
 * "kind" (<meta name="lc-page-kind">, set by BaseLayout) and writes
 * dist/_headers for Cloudflare Pages with the matching CSP and headers.
 *
 * It fails the build if any HTML page lacks a kind, so a new page can never
 * silently ship without a security posture.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildHeadersFile } from '../src/config/security.mjs';

/** @param {string} dir @returns {Promise<string[]>} */
async function htmlFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((e) => {
      const p = join(dir, e.name);
      if (e.isDirectory()) return htmlFiles(p);
      return Promise.resolve(e.name.endsWith('.html') ? [p] : []);
    }),
  );
  return nested.flat();
}

/** @param {string} file @param {string} root */
function routeFor(file, root) {
  const rel = relative(root, file).split(sep).join('/');
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return `/${rel.slice(0, -'index.html'.length)}`;
  return `/${rel}`;
}

/**
 * @param {{ ads?: boolean, analytics?: boolean }} [options]
 * @returns {import('astro').AstroIntegration}
 */
export default function securityHeaders(options = {}) {
  return {
    name: 'lavendercipher:security-headers',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const files = await htmlFiles(root);
        /** @type {{ path: string, kind: any }[]} */
        const pages = [];
        for (const file of files) {
          const html = await readFile(file, 'utf8');
          const match = html.match(/<meta name="lc-page-kind" content="([a-z]+)"/);
          const route = routeFor(file, root);
          if (!match) throw new Error(`[security-headers] ${route} does not declare a page kind (use BaseLayout).`);
          pages.push({ path: route, kind: match[1] });
        }
        pages.sort((a, b) => a.path.localeCompare(b.path));
        await writeFile(join(root, '_headers'), buildHeadersFile(pages, options), 'utf8');
        logger.info(`Wrote _headers for ${pages.length} pages.`);
      },
    },
  };
}
