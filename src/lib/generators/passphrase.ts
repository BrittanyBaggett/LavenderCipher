/**
 * Passphrase generator: words are picked uniformly at random from the EFF
 * Large Wordlist (7,776 words, about 12.9 bits each) with the Web Crypto API.
 */
import { securePick, secureRandomInt } from '../crypto/random';
import { BITS_PER_WORD, EFF_WORDLIST } from '../wordlist';

export const PASSPHRASE_MIN_WORDS = 3;
export const PASSPHRASE_MAX_WORDS = 12;
export const PASSPHRASE_DEFAULT_WORDS = 6;
export const PASSPHRASE_MAX_SEPARATOR_LENGTH = 3;
export const PASSPHRASE_SYMBOLS = '!@#$%^&*?+=~';

export type Capitalization = 'lower' | 'title' | 'one-upper';

export interface PassphraseOptions {
  words: number;
  separator: string;
  capitalization: Capitalization;
  includeNumber: boolean;
  includeSymbol: boolean;
}

export const DEFAULT_PASSPHRASE_OPTIONS: PassphraseOptions = {
  words: PASSPHRASE_DEFAULT_WORDS,
  separator: '-',
  capitalization: 'lower',
  includeNumber: false,
  includeSymbol: false,
};

export function clampWords(n: number): number {
  if (!Number.isFinite(n)) return PASSPHRASE_DEFAULT_WORDS;
  return Math.min(PASSPHRASE_MAX_WORDS, Math.max(PASSPHRASE_MIN_WORDS, Math.round(n)));
}

/** Keeps the separator printable, short and free of line breaks. */
export function sanitizeSeparator(separator: string): string {
  return Array.from(separator.replace(/[\r\n\t]/g, ''))
    .slice(0, PASSPHRASE_MAX_SEPARATOR_LENGTH)
    .join('');
}

const titleCase = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);

export function generatePassphrase(options: PassphraseOptions): string {
  const count = clampWords(options.words);
  const separator = sanitizeSeparator(options.separator);
  const words = Array.from({ length: count }, () => securePick(EFF_WORDLIST));

  let styled = words.map((w) => (options.capitalization === 'title' ? titleCase(w) : w));
  if (options.capitalization === 'one-upper') {
    const idx = secureRandomInt(count);
    styled = styled.map((w, i) => (i === idx ? w.toUpperCase() : w));
  }
  if (options.includeNumber) {
    const idx = secureRandomInt(count);
    const number = String(secureRandomInt(100)).padStart(2, '0');
    styled[idx] = `${styled[idx]}${number}`;
  }
  if (options.includeSymbol) {
    const idx = secureRandomInt(count);
    styled[idx] = `${styled[idx]}${securePick(Array.from(PASSPHRASE_SYMBOLS))}`;
  }
  return styled.join(separator);
}

/**
 * Approximate entropy (bits) of the generation method. The separator and
 * "Title Case" are fixed choices and add nothing. Random choices (which word
 * is uppercased, the two-digit number, the symbol, and where each goes) add
 * their log2 of possibilities.
 */
export function passphraseEntropy(options: PassphraseOptions): number {
  const n = clampWords(options.words);
  let bits = n * BITS_PER_WORD;
  if (options.capitalization === 'one-upper') bits += Math.log2(n);
  if (options.includeNumber) bits += Math.log2(100) + Math.log2(n);
  if (options.includeSymbol) bits += Math.log2(PASSPHRASE_SYMBOLS.length) + Math.log2(n);
  return bits;
}
