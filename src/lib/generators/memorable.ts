/**
 * Memorable password generator.
 *
 * Builds passwords from random words (EFF Large Wordlist), a random two-digit
 * number, a random symbol and random capitalization, joined either by a random
 * separator or in CamelCase. All randomness comes from the Web Crypto API.
 *
 * An optional "inspiration" word or phrase from the user is mixed in to help
 * memorability, but it counts as ZERO bits of entropy: an attacker who knows
 * you might guess it. Strength comes only from the random parts.
 */
import { securePick, secureRandomInt } from '../crypto/random';
import { BITS_PER_WORD, EFF_WORDLIST } from '../wordlist';

export const MEMORABLE_COUNT = 5;
export const MEMORABLE_SYMBOLS = '!@#$%&*?+=';
export const MEMORABLE_SEPARATORS = ['-', '.', '_', '+', '=', '~', '/', ':'] as const;
export const INSPIRATION_MAX_LENGTH = 24;

export interface MemorableSuggestion {
  password: string;
  /** Approximate entropy of the random parts only (bits). */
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
  const cleaned = input
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}]+/gu, '')
    .slice(0, INSPIRATION_MAX_LENGTH);
  return cleaned;
}

const titleCase = (w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();

function styleInspiration(word: string): string {
  // Capitalization variety only. It adds no counted entropy.
  const variants = [word.toLowerCase(), titleCase(word), word.toUpperCase()];
  return variants[secureRandomInt(variants.length)]!;
}

function buildCandidate(inspiration: string): MemorableSuggestion {
  const randomWordCount = inspiration ? 3 : 4;
  const words = Array.from({ length: randomWordCount }, () => securePick(EFF_WORDLIST));
  let bits = randomWordCount * BITS_PER_WORD;

  const camel = secureRandomInt(9) === 0; // 1 in 9: CamelCase, otherwise one of 8 separators
  const separator = camel ? '' : securePick(MEMORABLE_SEPARATORS);
  // Style choice adds entropy but is not counted, to keep the figure conservative.

  let tokens = words.map((w) => {
    if (camel) return titleCase(w);
    // Each random word is Title Case or lowercase: 1 bit per word.
    bits += 1;
    return secureRandomInt(2) === 0 ? titleCase(w) : w;
  });

  if (inspiration) {
    const insertAt = secureRandomInt(tokens.length + 1); // position counted as 0 bits as well
    const styled = camel ? titleCase(inspiration) : styleInspiration(inspiration);
    tokens = [...tokens.slice(0, insertAt), styled, ...tokens.slice(insertAt)];
  }

  // Two-digit number appended to a randomly chosen token.
  const numberAt = secureRandomInt(tokens.length);
  const number = String(secureRandomInt(100)).padStart(2, '0');
  tokens[numberAt] = `${tokens[numberAt]}${number}`;
  bits += Math.log2(100) + Math.log2(tokens.length);

  const symbolAt = secureRandomInt(tokens.length);
  tokens[symbolAt] = `${tokens[symbolAt]}${securePick(Array.from(MEMORABLE_SYMBOLS))}`;
  bits += Math.log2(MEMORABLE_SYMBOLS.length) + Math.log2(tokens.length);

  return {
    password: tokens.join(separator),
    entropyBits: bits,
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
