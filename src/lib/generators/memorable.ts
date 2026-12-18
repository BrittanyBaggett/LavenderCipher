/**
 * Memorable password generator.
 *
 * Builds passwords from random words (EFF Large Wordlist), a random two-digit
 * number, a random symbol and random capitalization, joined either by a random
 * separator or in CamelCase. Every password is at most MEMORABLE_MAX_LENGTH
 * characters. All randomness comes from the Web Crypto API.
 *
 * Length cap: words are drawn uniformly, and any draw whose words are too long
 * to fit is discarded and redrawn (rejection sampling). Every fitting
 * combination stays equally likely, and the entropy shown is the exact count
 * of fitting combinations, so the cap's cost in strength is reported honestly.
 *
 * An optional "inspiration" word or phrase from the user is mixed in to help
 * memorability, but it counts as ZERO bits of entropy: an attacker who knows
 * you might guess it. Strength comes only from the random parts.
 */
import { securePick, secureRandomInt } from '../crypto/random';
import { log2BigInt } from '../entropy';
import { EFF_WORDLIST } from '../wordlist';

export const MEMORABLE_COUNT = 5;
export const MEMORABLE_MAX_LENGTH = 30;
export const MEMORABLE_SYMBOLS = '!@#$%&*?+=';
/** Separators share no characters with MEMORABLE_SYMBOLS, so symbols stay distinguishable. */
export const MEMORABLE_SEPARATORS = ['-', '.', '_', '~', '/', ':'] as const;
export const INSPIRATION_MAX_LENGTH = 12;
/** Random words used when they fit: four, or three alongside an inspiration word. */
const PREFERRED_WORDS = 4;
const PREFERRED_WORDS_WITH_INSPIRATION = 3;
/** Characters added by the two-digit number and the symbol. */
const EXTRAS_LENGTH = 3;

export interface MemorableSuggestion {
  password: string;
  /** Entropy of the random parts only (bits), accounting for the length cap. */
  entropyBits: number;
  usesInspiration: boolean;
  style: 'separated' | 'camel';
}

export interface MemorableOptions {
  inspiration?: string;
  count?: number;
  /**
   * Optional quality gate, such as the pattern-aware strength estimator.
   * Candidates it rejects are regenerated, up to a fixed number of attempts.
   */
  accept?: (password: string) => boolean;
}

/**
 * Normalizes user inspiration text: keeps letters and digits only, removes
 * spaces and caps the length. Returns '' if nothing usable remains.
 */
export function sanitizeInspiration(input: string | undefined): string {
  if (!input) return '';
  return input
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}]+/gu, '')
    .slice(0, INSPIRATION_MAX_LENGTH);
}

// ---------- Counting word combinations that fit (exact, BigInt) ----------

const WORD_LENGTH_COUNTS: ReadonlyMap<number, number> = (() => {
  const m = new Map<number, number>();
  for (const w of EFF_WORDLIST) m.set(w.length, (m.get(w.length) ?? 0) + 1);
  return m;
})();

const fitCache = new Map<string, bigint>();

/** Number of ordered k-word sequences whose total length is at most `budget`. */
export function countWordSequences(k: number, budget: number): bigint {
  if (budget < 0) return 0n;
  if (k === 0) return 1n;
  const key = `${k}:${budget}`;
  const cached = fitCache.get(key);
  if (cached !== undefined) return cached;
  let total = 0n;
  for (const [len, n] of WORD_LENGTH_COUNTS) {
    if (len <= budget) total += BigInt(n) * countWordSequences(k - 1, budget - len);
  }
  fitCache.set(key, total);
  return total;
}

/** Characters available for the random words, given the other parts. */
function wordBudget(k: number, inspirationLength: number, separatorLength: number): number {
  const tokens = k + (inspirationLength > 0 ? 1 : 0);
  return MEMORABLE_MAX_LENGTH - EXTRAS_LENGTH - inspirationLength - (tokens - 1) * separatorLength;
}

/** Entropy (bits) of the random parts for a given structure. */
function structureBits(k: number, inspirationLength: number, camel: boolean): number {
  const fits = countWordSequences(k, wordBudget(k, inspirationLength, camel ? 0 : 1));
  if (fits === 0n) return -Infinity;
  const tokens = k + (inspirationLength > 0 ? 1 : 0);
  const capitalization = camel ? 0 : k; // each random word Title Case or lowercase: 1 bit
  const number = Math.log2(100) + Math.log2(tokens);
  const symbol = Math.log2(MEMORABLE_SYMBOLS.length) + Math.log2(tokens);
  return log2BigInt(fits) + capitalization + number + symbol;
}

/** Picks how many random words to use: the preferred number if it fits, else the strongest that does. */
function chooseWordCount(inspirationLength: number, camel: boolean): number {
  const preferred = inspirationLength > 0 ? PREFERRED_WORDS_WITH_INSPIRATION : PREFERRED_WORDS;
  let best = 1;
  let bestBits = -Infinity;
  for (let k = preferred; k >= 1; k -= 1) {
    const bits = structureBits(k, inspirationLength, camel);
    // Prefer more words (more memorable phrasing) unless fewer words are clearly stronger.
    if (bits > bestBits + 1) {
      best = k;
      bestBits = bits;
    }
  }
  return best;
}

// ---------- Building a suggestion ----------

const titleCase = (w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();

function styleInspiration(word: string): string {
  // Capitalization variety only. It adds no counted entropy.
  const variants = [word.toLowerCase(), titleCase(word), word.toUpperCase()];
  return variants[secureRandomInt(variants.length)]!;
}

/** Draws k uniform random words whose total length fits the budget (rejection sampling). */
function drawFittingWords(k: number, budget: number): string[] {
  for (let attempt = 0; attempt < 200_000; attempt += 1) {
    const words = Array.from({ length: k }, () => securePick(EFF_WORDLIST));
    if (words.reduce((n, w) => n + w.length, 0) <= budget) return words;
  }
  throw new Error('Could not fit words within the length limit.');
}

function buildCandidate(inspiration: string): MemorableSuggestion {
  // 1 in (separators + 1): CamelCase, otherwise one of the separators.
  const camel = secureRandomInt(MEMORABLE_SEPARATORS.length + 1) === 0;
  const separator = camel ? '' : securePick(MEMORABLE_SEPARATORS);
  // Style choice adds entropy but is not counted, to keep the figure conservative.

  const k = chooseWordCount(inspiration.length, camel);
  const words = drawFittingWords(k, wordBudget(k, inspiration.length, separator.length));

  let tokens = words.map((w) => (camel || secureRandomInt(2) === 0 ? titleCase(w) : w));

  if (inspiration) {
    const insertAt = secureRandomInt(tokens.length + 1); // position counted as 0 bits as well
    const styled = camel ? titleCase(inspiration) : styleInspiration(inspiration);
    tokens = [...tokens.slice(0, insertAt), styled, ...tokens.slice(insertAt)];
  }

  // Two-digit number appended to a randomly chosen token.
  const numberAt = secureRandomInt(tokens.length);
  tokens[numberAt] = `${tokens[numberAt]}${String(secureRandomInt(100)).padStart(2, '0')}`;

  // One symbol appended to a randomly chosen token.
  const symbolAt = secureRandomInt(tokens.length);
  tokens[symbolAt] = `${tokens[symbolAt]}${securePick(Array.from(MEMORABLE_SYMBOLS))}`;

  return {
    password: tokens.join(separator),
    entropyBits: structureBits(k, inspiration.length, camel),
    usesInspiration: Boolean(inspiration),
    style: camel ? 'camel' : 'separated',
  };
}

export function generateMemorablePasswords(options: MemorableOptions = {}): MemorableSuggestion[] {
  const inspiration = sanitizeInspiration(options.inspiration);
  const count = Math.max(1, Math.min(10, options.count ?? MEMORABLE_COUNT));
  const results: MemorableSuggestion[] = [];
  const seen = new Set<string>();
  let attempts = 0;

  while (results.length < count && attempts < count * 40) {
    attempts += 1;
    const candidate = buildCandidate(inspiration);
    if (seen.has(candidate.password)) continue;
    if (options.accept && !options.accept(candidate.password)) continue;
    seen.add(candidate.password);
    results.push(candidate);
  }
  // If the quality gate is unusually strict, fill the rest without it rather than return fewer.
  while (results.length < count) {
    const candidate = buildCandidate(inspiration);
    if (!seen.has(candidate.password)) {
      seen.add(candidate.password);
      results.push(candidate);
    }
  }
  return results;
}
