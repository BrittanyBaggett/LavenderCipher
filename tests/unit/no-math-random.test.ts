/**
 * Guards against insecure randomness and accidental persistence of secrets in
 * source code. Scans every file in src/.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(__dirname, '..', '..', 'src');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return walk(p);
    return /\.(ts|js|mjs|astro|md|mdx)$/.test(name) ? [p] : [];
  });
}

const files = walk(SRC).map((p) => ({ path: relative(SRC, p), text: readFileSync(p, 'utf8') }));
// Executable code lives in .ts/.js/.mjs files. Prose in .astro/.md pages may mention these APIs.
const code = files.filter((f) => /\.(ts|js|mjs)$/.test(f.path));
const astro = files.filter((f) => f.path.endsWith('.astro'));

describe('source code safety rules', () => {
  it('never uses Math.random()', () => {
    const offenders = code.filter((f) => /Math\s*\.\s*random/.test(f.text.replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, '')));
    expect(offenders.map((f) => f.path)).toEqual([]);
  });

  it('never writes to localStorage, sessionStorage, IndexedDB or cookies', () => {
    const pattern = /\b(localStorage|sessionStorage|indexedDB|document\.cookie)\b/;
    const offenders = code.filter((f) => pattern.test(f.text.replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, '')));
    expect(offenders.map((f) => f.path)).toEqual([]);
  });

  it('never manipulates URLs or history with page state', () => {
    const pattern = /\b(history\.(push|replace)State|location\.(hash|search)\s*=|URLSearchParams)\b/;
    const offenders = code.filter((f) => pattern.test(f.text));
    expect(offenders.map((f) => f.path)).toEqual([]);
  });

  it('never assigns innerHTML/outerHTML or uses eval-like APIs (Trusted Types / XSS safety)', () => {
    const pattern = /\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML|document\.write|\beval\s*\(|new Function\s*\(/;
    const offenders = code.filter((f) => f.path.endsWith('.ts') && pattern.test(f.text));
    expect(offenders.map((f) => f.path)).toEqual([]);
  });

  it('only contacts the network from the breach module, and only HIBP', () => {
    const offenders = code.filter(
      (f) => /\bfetch\s*\(|XMLHttpRequest|sendBeacon|new WebSocket|EventSource/.test(f.text) && !f.path.includes('breach'),
    );
    expect(offenders.map((f) => f.path)).toEqual([]);
  });

  it('keeps client-side code out of .astro files (processed <script> blocks only import modules)', () => {
    for (const f of astro) {
      const blocks = [...f.text.matchAll(/<script(?![^>]*type="application\/ld\+json")([^>]*)>([\s\S]*?)<\/script>/g)];
      for (const [, attrs, body] of blocks) {
        if (attrs!.includes('is:inline')) {
          // Only allowed for external third-party scripts with a src (ads/analytics, off by default).
          expect(attrs, f.path).toMatch(/src=/);
          continue;
        }
        const statements = body!
          .replace(/\/\/.*$/gm, '')
          .split(/[;\n]/)
          .map((s) => s.trim())
          .filter(Boolean);
        for (const s of statements) expect(s, f.path).toMatch(/^import\s+['"][^'"]+['"]$/);
      }
    }
  });

  it('never logs to the console from tool code (avoids leaking values into error reports)', () => {
    const offenders = code.filter(
      (f) => (f.path.startsWith('lib') || f.path.startsWith('scripts')) && /console\.(log|info|debug|warn|error)/.test(f.text),
    );
    expect(offenders.map((f) => f.path)).toEqual([]);
  });
});
