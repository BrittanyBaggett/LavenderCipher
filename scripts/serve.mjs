#!/usr/bin/env node
// @ts-check
/**
 * Local static server for the production build (dist/) that applies the
 * generated Cloudflare Pages `_headers` file, so security headers and the CSP
 * can be previewed and tested locally the way they behave in production.
 *
 * Usage: node scripts/serve.mjs [--port 4321] [--dir dist]
 *
 * Emulates the Cloudflare Pages behavior this project relies on: path rules
 * with `*` splats, `! Header` detach lines, trailing-slash redirects, and the
 * 404 page. It's a test and preview tool, not a production server.
 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';

const args = process.argv.slice(2);
/** @param {string} name @param {string} fallback */
const arg = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return (i >= 0 && args[i + 1]) || fallback;
};
const PORT = Number(arg('port', process.env.PORT ?? '4321'));
const ROOT = resolve(arg('dir', 'dist'));

/** @type {Record<string, string>} */
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

/** @typedef {{ pattern: string, set: [string, string][], detach: string[] }} Rule */

/** @param {string} text @returns {Rule[]} */
export function parseHeaders(text) {
  /** @type {Rule[]} */
  const rules = [];
  /** @type {Rule | null} */
  let current = null;
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim() || raw.trim().startsWith('#')) continue;
    if (!/^\s/.test(raw)) {
      current = { pattern: raw.trim(), set: [], detach: [] };
      rules.push(current);
      continue;
    }
    if (!current) continue;
    const line = raw.trim();
    if (line.startsWith('!')) current.detach.push(line.slice(1).trim().toLowerCase());
    else {
      const idx = line.indexOf(':');
      current.set.push([line.slice(0, idx).trim(), line.slice(idx + 1).trim()]);
    }
  }
  return rules;
}

/** @param {string} pattern @param {string} path */
export function matches(pattern, path) {
  if (!pattern.includes('*')) return pattern === path;
  const re = new RegExp(`^${pattern.split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`);
  return re.test(path);
}

/** @param {Rule[]} rules @param {string} path */
export function headersFor(rules, path) {
  /** @type {Map<string, { name: string, value: string }>} */
  const out = new Map();
  for (const rule of rules) {
    if (!matches(rule.pattern, path)) continue;
    for (const name of rule.detach) out.delete(name);
    for (const [name, value] of rule.set) {
      const key = name.toLowerCase();
      const existing = out.get(key);
      out.set(key, { name, value: existing ? `${existing.value}, ${value}` : value });
    }
  }
  return Object.fromEntries([...out.values()].map((h) => [h.name, h.value]));
}

/** @param {string} p */
async function fileExists(p) {
  try {
    return (await stat(p)).isFile();
  } catch {
    return false;
  }
}

async function main() {
  /** @type {Rule[]} */
  let rules = [];
  try {
    rules = parseHeaders(await readFile(join(ROOT, '_headers'), 'utf8'));
  } catch {
    console.warn('No _headers file found in', ROOT, '(run `npm run build` first)');
  }

  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);
      const pathname = decodeURIComponent(url.pathname);
      const safe = normalize(join(ROOT, pathname));
      if (!safe.startsWith(ROOT + sep) && safe !== ROOT) {
        res.writeHead(400).end('Bad request');
        return;
      }

      let filePath = safe;
      let status = 200;
      if (pathname.endsWith('/')) filePath = join(safe, 'index.html');
      else if (!extname(pathname) && (await fileExists(join(safe, 'index.html')))) {
        res.writeHead(308, { Location: `${pathname}/${url.search}` }).end();
        return;
      }
      if (!(await fileExists(filePath)) || pathname === '/_headers') {
        filePath = join(ROOT, '404.html');
        status = 404;
      }

      const body = await readFile(filePath);
      const headers = {
        ...headersFor(rules, status === 404 ? '/404.html' : pathname),
        'Content-Type': TYPES[extname(filePath)] ?? 'application/octet-stream',
      };
      res.writeHead(status, headers);
      res.end(req.method === 'HEAD' ? undefined : body);
    } catch (err) {
      res.writeHead(500).end('Server error');
    }
  });

  server.listen(PORT, () => {
    console.log(`LavenderCipher preview with production headers: http://localhost:${PORT}/`);
  });
}

if (import.meta.url === `file:///${process.argv[1]?.replace(/\\/g, '/').replace(/^\//, '')}` || process.argv[1]?.endsWith('serve.mjs')) {
  main();
}
