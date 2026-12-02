/**
 * Random password generator: each character is picked independently and
 * uniformly from the selected character classes using the Web Crypto API.
 */
import { secureRandomString } from '../crypto/random';
import { countStringsWithEveryClass, log2BigInt, uniformEntropyBits } from '../entropy';
import { AMBIGUOUS, CHAR_CLASSES, type CharClass } from './charsets';

export const RANDOM_MIN_LENGTH = 8;
export const RANDOM_MAX_LENGTH = 128;
export const RANDOM_DEFAULT_LENGTH = 20;
export const RANDOM_MAX_COUNT = 20;

export interface RandomPasswordOptions {
  length: number;
  upper: boolean;
  lower: boolean;
  digits: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
  /** Extra characters the user never wants to see. */
  exclude: string;
  /** Guarantee at least one character from every selected class. */
  requireEachClass: boolean;
}

export const DEFAULT_RANDOM_OPTIONS: RandomPasswordOptions = {
  length: RANDOM_DEFAULT_LENGTH,
  upper: true,
  lower: true,
  digits: true,
  symbols: true,
  excludeAmbiguous: false,
  exclude: '',
  requireEachClass: true,
};

export class GeneratorOptionsError extends Error {}

export function clampLength(length: number): number {
  if (!Number.isFinite(length)) return RANDOM_DEFAULT_LENGTH;
  return Math.min(RANDOM_MAX_LENGTH, Math.max(RANDOM_MIN_LENGTH, Math.round(length)));
}

/** Returns the usable characters for each selected class after exclusions. */
export function buildClasses(options: RandomPasswordOptions): string[][] {
  const excluded = new Set(Array.from(options.exclude));
  if (options.excludeAmbiguous) for (const ch of AMBIGUOUS) excluded.add(ch);

  const classes: string[][] = [];
  (Object.keys(CHAR_CLASSES) as CharClass[]).forEach((key) => {
    if (!options[key]) return;
    const chars = Array.from(CHAR_CLASSES[key].chars).filter((ch) => !excluded.has(ch));
    if (chars.length > 0) classes.push(chars);
  });

  const poolSize = classes.reduce((n, c) => n + c.length, 0);
  if (poolSize < 2) {
    throw new GeneratorOptionsError(
      'Select at least one character type, and leave at least two characters available after exclusions.',
    );
  }
  return classes;
}

function requiresEachClass(options: RandomPasswordOptions, classes: string[][]): boolean {
  return options.requireEachClass && classes.length > 1 && classes.length <= clampLength(options.length);
}

export function generateRandomPassword(options: RandomPasswordOptions): string {
  const length = clampLength(options.length);
  const classes = buildClasses(options);
  const pool = classes.flat();

  if (!requiresEachClass(options, classes)) return secureRandomString(pool, length);

  // Rejection sampling: draw complete passwords until one contains every class.
  // Every valid password stays equally likely, unlike "insert one of each then
  // shuffle", which skews the distribution.
  const classSets = classes.map((c) => new Set(c));
  for (let attempt = 0; attempt < 10_000; attempt += 1) {
    const candidate = secureRandomString(pool, length);
    const chars = Array.from(candidate);
    if (classSets.every((set) => chars.some((ch) => set.has(ch)))) return candidate;
  }
  // Practically unreachable for length >= 8 with the shipped character sets.
  throw new GeneratorOptionsError('Could not satisfy the character requirements. Try a longer length.');
}

export function generateRandomPasswords(options: RandomPasswordOptions, count: number): string[] {
  const n = Math.min(RANDOM_MAX_COUNT, Math.max(1, Math.round(count)));
  return Array.from({ length: n }, () => generateRandomPassword(options));
}

/** Exact entropy (bits) of the generation method for these options. */
export function randomPasswordEntropy(options: RandomPasswordOptions): number {
  const length = clampLength(options.length);
  const classes = buildClasses(options);
  const poolSize = classes.reduce((n, c) => n + c.length, 0);
  if (!requiresEachClass(options, classes)) return uniformEntropyBits(poolSize, length);
  return log2BigInt(countStringsWithEveryClass(classes.map((c) => c.length), length));
}

export function poolSizeFor(options: RandomPasswordOptions): number {
  return buildClasses(options).reduce((n, c) => n + c.length, 0);
}
