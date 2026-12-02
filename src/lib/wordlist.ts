/**
 * EFF Large Wordlist for passphrases (7,776 words).
 *
 * Source: Electronic Frontier Foundation, https://www.eff.org/dice
 * License: Creative Commons Attribution 3.0 United States (CC BY 3.0 US).
 * The unmodified file is bundled at src/data/eff_large_wordlist.txt.
 * Its SHA-256 is pinned in tests/unit/wordlist.test.ts.
 */
import raw from '../data/eff_large_wordlist.txt?raw';

export const EFF_WORDLIST: readonly string[] = Object.freeze(
  raw
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .map((line) => {
      const word = line.split('\t')[1];
      if (!word) throw new Error(`Malformed wordlist line: ${line}`);
      return word.trim();
    }),
);

export const EFF_WORDLIST_SIZE = EFF_WORDLIST.length;
export const BITS_PER_WORD = Math.log2(EFF_WORDLIST_SIZE);
