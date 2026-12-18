/**
 * "Silly sentence" memorable passwords, e.g. GrumpyWizardsJuggle742ShinyMoonstones!
 *
 * Each password fills a grammar template with words picked uniformly at
 * random (Web Crypto API) from original themed word lists (src/data/phrases.ts),
 * plus a random number (2–999) that reads as a count, and a random symbol.
 * The result reads like a funny saying but is not a known phrase, which is
 * what keeps it secure. Never use real quotes or sayings as passwords.
 *
 * Two kinds:
 *  - short: [adjective] [nouns] [verb] [number] [nouns] [symbol], at most 30 characters
 *  - long:  [adjective] [nouns] [verb] [number] [adjective] [nouns] [symbol], at most 40
 *
 * Length limits use rejection sampling: any draw that's too long is discarded
 * and redrawn, so every fitting combination is equally likely. The entropy
 * shown is the exact count of fitting combinations (BigInt arithmetic).
 */
import { securePick, secureRandomInt } from '../crypto/random';
import { log2BigInt } from '../entropy';
import { ADJECTIVES, THEMES, VERBS, wordList, type ThemeId } from '../../data/phrases';
import { MEMORABLE_SYMBOLS } from './memorable';

export type SentenceKind = 'short' | 'long';
export const SENTENCE_MAX_LENGTH: Record<SentenceKind, number> = { short: 30, long: 40 };
export const SENTENCE_NUMBER_MIN = 2;
export const SENTENCE_NUMBER_MAX = 999;
/** Default mix for one batch: three long (stronger) then two short (fits tight limits). */
export const SENTENCE_BATCH: readonly SentenceKind[] = ['long', 'long', 'long', 'short', 'short'];

type WordSlot = 'adjective' | 'noun' | 'verb';
const TEMPLATES: Record<SentenceKind, { before: WordSlot[]; after: WordSlot[] }> = {
  // words before the number, then words after it (the number reads as a count)
  short: { before: ['adjective', 'noun', 'verb'], after: ['noun'] },
  long: { before: ['adjective', 'noun', 'verb'], after: ['adjective', 'noun'] },
};

const ADJECTIVE_LIST = wordList(ADJECTIVES);
const VERB_LIST = wordList(VERBS);
const NOUN_LISTS = Object.fromEntries(
  Object.entries(THEMES).map(([id, t]) => [id, wordList(t.nouns)]),
) as Record<ThemeId, readonly string[]>;

function listFor(slot: WordSlot, theme: ThemeId): readonly string[] {
  if (slot === 'adjective') return ADJECTIVE_LIST;
  if (slot === 'verb') return VERB_LIST;
  return NOUN_LISTS[theme];
}

export interface SentenceSuggestion {
  password: string;
  /** Exact entropy of the generation method for this kind and theme (bits). */
  entropyBits: number;
  kind: SentenceKind;
  theme: ThemeId;
}

// ---------- Exact counting ----------

function lengthHistogram(list: readonly string[]): Map<number, bigint> {
  const m = new Map<number, bigint>();
  for (const w of list) m.set(w.length, (m.get(w.length) ?? 0n) + 1n);
  return m;
}

/** ways[b] = number of word sequences (one word per slot) with total length exactly b. */
function exactLengthWays(lists: readonly (readonly string[])[], maxLength: number): bigint[] {
  let ways: bigint[] = new Array(maxLength + 1).fill(0n);
  ways[0] = 1n;
  for (const list of lists) {
    const hist = lengthHistogram(list);
    const next: bigint[] = new Array(maxLength + 1).fill(0n);
    for (let b = 0; b <= maxLength; b += 1) {
      const current = ways[b]!;
      if (current === 0n) continue;
      for (const [len, n] of hist) if (b + len <= maxLength) next[b + len]! += current * n;
    }
    ways = next;
  }
  return ways;
}

/** How many numbers in [min, max] have each digit count. */
function numbersByDigits(): Map<number, bigint> {
  const m = new Map<number, bigint>();
  for (let d = 1; d <= String(SENTENCE_NUMBER_MAX).length; d += 1) {
    const lo = Math.max(SENTENCE_NUMBER_MIN, 10 ** (d - 1));
    const hi = Math.min(SENTENCE_NUMBER_MAX, 10 ** d - 1);
    if (hi >= lo) m.set(d, BigInt(hi - lo + 1));
  }
  return m;
}

const countCache = new Map<string, bigint>();

/** Exact number of distinct passwords this kind and theme can produce within its length limit. */
export function countSentences(kind: SentenceKind, theme: ThemeId): bigint {
  const key = `${kind}:${theme}`;
  const cached = countCache.get(key);
  if (cached !== undefined) return cached;
  const t = TEMPLATES[kind];
  const lists = [...t.before, ...t.after].map((s) => listFor(s, theme));
  const max = SENTENCE_MAX_LENGTH[kind];
  const ways = exactLengthWays(lists, max);
  // cumulative[b] = sequences with total length <= b
  const cumulative: bigint[] = [];
  ways.reduce((acc, w, i) => ((cumulative[i] = acc + w), acc + w), 0n);
  let total = 0n;
  for (const [digits, numbers] of numbersByDigits()) {
    const budget = max - digits - 1; // 1 symbol
    if (budget >= 0) total += numbers * cumulative[Math.min(budget, max)]! * BigInt(MEMORABLE_SYMBOLS.length);
  }
  countCache.set(key, total);
  return total;
}

export function sentenceEntropy(kind: SentenceKind, theme: ThemeId): number {
  return log2BigInt(countSentences(kind, theme));
}

// ---------- Generation ----------

const titleCase = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);

function draw(kind: SentenceKind, theme: ThemeId): string {
  const t = TEMPLATES[kind];
  const max = SENTENCE_MAX_LENGTH[kind];
  for (let attempt = 0; attempt < 100_000; attempt += 1) {
    const before = t.before.map((s) => titleCase(securePick(listFor(s, theme))));
    const after = t.after.map((s) => titleCase(securePick(listFor(s, theme))));
    const number = SENTENCE_NUMBER_MIN + secureRandomInt(SENTENCE_NUMBER_MAX - SENTENCE_NUMBER_MIN + 1);
    const symbol = securePick(Array.from(MEMORABLE_SYMBOLS));
    const password = `${before.join('')}${number}${after.join('')}${symbol}`;
    if (password.length <= max) return password;
  }
  throw new Error('Could not build a sentence within the length limit.');
}

export function generateSentence(kind: SentenceKind, theme: ThemeId): SentenceSuggestion {
  return { password: draw(kind, theme), entropyBits: sentenceEntropy(kind, theme), kind, theme };
}

export interface SentenceOptions {
  theme: ThemeId;
  kinds?: readonly SentenceKind[];
  /** Optional quality gate per kind; rejected candidates are redrawn a limited number of times. */
  accept?: (password: string, kind: SentenceKind) => boolean;
  /** Passwords to avoid repeating (e.g. other suggestions already on screen). */
  exclude?: Iterable<string>;
}

export function generateSentencePasswords(options: SentenceOptions): SentenceSuggestion[] {
  const kinds = options.kinds ?? SENTENCE_BATCH;
  const seen = new Set(options.exclude ?? []);
  return kinds.map((kind) => {
    let fallback: SentenceSuggestion | null = null;
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const s = generateSentence(kind, options.theme);
      if (seen.has(s.password)) continue;
      fallback ??= s;
      if (!options.accept || options.accept(s.password, kind)) {
        seen.add(s.password);
        return s;
      }
    }
    // Quality gate unusually strict: keep a unique candidate rather than return fewer.
    let s = fallback ?? generateSentence(kind, options.theme);
    while (seen.has(s.password)) s = generateSentence(kind, options.theme);
    seen.add(s.password);
    return s;
  });
}
