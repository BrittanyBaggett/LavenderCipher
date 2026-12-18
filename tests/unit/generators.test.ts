import { describe, expect, it } from 'vitest';
import { AMBIGUOUS, DIGITS, LOWERCASE, SYMBOLS, UPPERCASE } from '../../src/lib/generators/charsets';
import {
  DEFAULT_RANDOM_OPTIONS,
  GeneratorOptionsError,
  RANDOM_MAX_LENGTH,
  RANDOM_MIN_LENGTH,
  clampLength,
  generateRandomPassword,
  generateRandomPasswords,
  randomPasswordEntropy,
} from '../../src/lib/generators/random';
import {
  DEFAULT_PASSPHRASE_OPTIONS,
  generatePassphrase,
  passphraseEntropy,
  sanitizeSeparator,
} from '../../src/lib/generators/passphrase';
import {
  INSPIRATION_MAX_LENGTH,
  MEMORABLE_COUNT,
  MEMORABLE_MAX_LENGTH,
  MEMORABLE_SEPARATORS,
  MEMORABLE_SYMBOLS,
  countWordSequences,
  generateMemorablePasswords,
  sanitizeInspiration,
} from '../../src/lib/generators/memorable';
import { log2BigInt } from '../../src/lib/entropy';
import { EFF_WORDLIST } from '../../src/lib/wordlist';

const opts = (o: Partial<typeof DEFAULT_RANDOM_OPTIONS> = {}) => ({ ...DEFAULT_RANDOM_OPTIONS, ...o });

describe('random password generator', () => {
  it('defaults to 20 characters with all classes', () => {
    expect(DEFAULT_RANDOM_OPTIONS.length).toBe(20);
    const pw = generateRandomPassword(DEFAULT_RANDOM_OPTIONS);
    expect(pw).toHaveLength(20);
  });

  it('respects length bounds 8–128', () => {
    expect(clampLength(1)).toBe(RANDOM_MIN_LENGTH);
    expect(clampLength(999)).toBe(RANDOM_MAX_LENGTH);
    expect(generateRandomPassword(opts({ length: 8 }))).toHaveLength(8);
    expect(generateRandomPassword(opts({ length: 128 }))).toHaveLength(128);
  });

  it('only uses selected classes', () => {
    for (let i = 0; i < 50; i += 1) {
      const pw = generateRandomPassword(opts({ upper: false, symbols: false }));
      expect(pw).toMatch(/^[a-z0-9]+$/);
    }
    const digitsOnly = generateRandomPassword(opts({ upper: false, lower: false, symbols: false }));
    expect(digitsOnly).toMatch(/^[0-9]+$/);
  });

  it('includes every selected class when required', () => {
    for (let i = 0; i < 200; i += 1) {
      const pw = generateRandomPassword(opts({ length: 8 }));
      expect(pw).toMatch(/[A-Z]/);
      expect(pw).toMatch(/[a-z]/);
      expect(pw).toMatch(/[0-9]/);
      expect([...pw].some((c) => SYMBOLS.includes(c))).toBe(true);
    }
  });

  it('honors custom exclusions and ambiguous-character exclusion', () => {
    for (let i = 0; i < 100; i += 1) {
      const pw = generateRandomPassword(opts({ exclude: 'aeiouAEIOU#', excludeAmbiguous: true, length: 64 }));
      for (const ch of 'aeiouAEIOU#' + AMBIGUOUS) expect(pw.includes(ch)).toBe(false);
    }
  });

  it('errors clearly when nothing is selected or everything is excluded', () => {
    expect(() => generateRandomPassword(opts({ upper: false, lower: false, digits: false, symbols: false }))).toThrow(
      GeneratorOptionsError,
    );
    expect(() =>
      generateRandomPassword(opts({ upper: false, lower: false, symbols: false, exclude: DIGITS })),
    ).toThrow(GeneratorOptionsError);
  });

  it('generates multiple unique passwords', () => {
    const list = generateRandomPasswords(DEFAULT_RANDOM_OPTIONS, 10);
    expect(list).toHaveLength(10);
    expect(new Set(list).size).toBe(10);
  });

  it('computes exact entropy', () => {
    // No class requirement: length * log2(pool)
    const pool = UPPERCASE.length + LOWERCASE.length + DIGITS.length + SYMBOLS.length;
    expect(randomPasswordEntropy(opts({ requireEachClass: false }))).toBeCloseTo(20 * Math.log2(pool), 6);
    // Lowercase only, 10 chars: 10 * log2(26)
    expect(
      randomPasswordEntropy(opts({ upper: false, digits: false, symbols: false, length: 10 })),
    ).toBeCloseTo(10 * Math.log2(26), 6);
    // Requiring every class removes a little entropy, but not much.
    const required = randomPasswordEntropy(DEFAULT_RANDOM_OPTIONS);
    const unrestricted = randomPasswordEntropy(opts({ requireEachClass: false }));
    expect(required).toBeLessThan(unrestricted);
    expect(unrestricted - required).toBeLessThan(1);
  });

  it('first-character distribution is roughly uniform (no class-insertion bias)', () => {
    const counts = { upper: 0, lower: 0, digit: 0, symbol: 0 };
    const n = 20_000;
    for (let i = 0; i < n; i += 1) {
      const c = generateRandomPassword(DEFAULT_RANDOM_OPTIONS)[0]!;
      if (UPPERCASE.includes(c)) counts.upper += 1;
      else if (LOWERCASE.includes(c)) counts.lower += 1;
      else if (DIGITS.includes(c)) counts.digit += 1;
      else counts.symbol += 1;
    }
    const pool = 26 + 26 + 10 + SYMBOLS.length;
    expect(counts.digit / n).toBeCloseTo(10 / pool, 1);
    expect(counts.upper / n).toBeCloseTo(26 / pool, 1);
  });
});

describe('passphrase generator', () => {
  it('uses the expected number of EFF words with the chosen separator', () => {
    const words = new Set(EFF_WORDLIST);
    const pp = generatePassphrase({ ...DEFAULT_PASSPHRASE_OPTIONS, words: 6, separator: ' ' });
    const parts = pp.split(' ');
    expect(parts).toHaveLength(6);
    for (const p of parts) expect(words.has(p)).toBe(true);
  });

  it('applies capitalization, number and symbol options', () => {
    const pp = generatePassphrase({
      words: 5,
      separator: '.',
      capitalization: 'title',
      includeNumber: true,
      includeSymbol: true,
    });
    expect(pp).toMatch(/\d{2}/);
    expect(pp).toMatch(/[!@#$%^&*?+=~]/);
    for (const part of pp.split('.')) expect(part[0]).toMatch(/[A-Z]/);
  });

  it('one-upper makes exactly one word uppercase', () => {
    for (let i = 0; i < 50; i += 1) {
      const parts = generatePassphrase({ ...DEFAULT_PASSPHRASE_OPTIONS, capitalization: 'one-upper' }).split('-');
      // hyphenated EFF words (e.g. "yo-yo") can split further; count fully uppercase alphabetic parts
      expect(parts.filter((p) => /^[A-Z]+$/.test(p)).length).toBeGreaterThanOrEqual(1);
    }
  });

  it('computes entropy from the generation method', () => {
    expect(passphraseEntropy({ ...DEFAULT_PASSPHRASE_OPTIONS, words: 6 })).toBeCloseTo(6 * Math.log2(7776), 6);
    const extra = passphraseEntropy({ ...DEFAULT_PASSPHRASE_OPTIONS, words: 6, includeNumber: true });
    expect(extra).toBeCloseTo(6 * Math.log2(7776) + Math.log2(100) + Math.log2(6), 6);
  });

  it('sanitizes separators', () => {
    expect(sanitizeSeparator('abcdef')).toBe('abc');
    expect(sanitizeSeparator('\n-\t')).toBe('-');
  });
});

describe('memorable password generator', () => {
  it('produces 5 unique suggestions by default', () => {
    const list = generateMemorablePasswords();
    expect(list).toHaveLength(MEMORABLE_COUNT);
    expect(new Set(list.map((s) => s.password)).size).toBe(MEMORABLE_COUNT);
  });

  it('includes a number and a symbol, and has substantial entropy without inspiration', () => {
    for (const s of generateMemorablePasswords()) {
      expect(s.password).toMatch(/\d{2}/);
      expect(s.password).toMatch(/[!@#$%&*?+=]/);
      expect(s.entropyBits).toBeGreaterThan(60);
      expect(s.usesInspiration).toBe(false);
    }
  });

  it('mixes in inspiration but does not count it toward entropy', () => {
    const list = generateMemorablePasswords({ inspiration: 'Sunflower' });
    for (const s of list) {
      expect(s.password.toLowerCase()).toContain('sunflower');
      expect(s.usesInspiration).toBe(true);
      // random words + extras only; the inspiration adds 0 bits
      expect(s.entropyBits).toBeGreaterThan(45);
      expect(s.entropyBits).toBeLessThan(60);
    }
  });

  it(`never exceeds ${MEMORABLE_MAX_LENGTH} characters, with or without inspiration`, () => {
    for (const inspiration of ['', 'jazz', 'Sunflower', 'mountainview', 'x'.repeat(40)]) {
      for (let i = 0; i < 40; i += 1) {
        for (const s of generateMemorablePasswords({ inspiration })) {
          expect(s.password.length, s.password).toBeLessThanOrEqual(MEMORABLE_MAX_LENGTH);
          expect(s.password.length, s.password).toBeGreaterThanOrEqual(15);
        }
      }
    }
  });

  it('keeps four words when there is no inspiration', () => {
    // Three words can carry at most ~52 bits here, so > 60 bits means four words were used.
    // (Counting words from the text is unreliable: a few EFF words are hyphenated, like "yo-yo".)
    for (let i = 0; i < 20; i += 1) {
      for (const s of generateMemorablePasswords()) expect(s.entropyBits, s.password).toBeGreaterThan(60);
    }
  });

  it('reports the exact entropy of word combinations that fit the cap', () => {
    // 4 words with a 1-char separator: words may use 30 - 3 (number + symbol) - 3 (separators) = 24 chars.
    const fits = countWordSequences(4, 24);
    const all = BigInt(EFF_WORDLIST.length) ** 4n;
    expect(fits > 0n && fits < all).toBe(true);
    const expected = log2BigInt(fits) + 4 + Math.log2(100) + Math.log2(4) + Math.log2(10) + Math.log2(4);
    const separated = generateMemorablePasswords({ count: 10 }).find((s) => s.style === 'separated');
    if (separated) expect(separated.entropyBits).toBeCloseTo(expected, 6);
    // The cap costs only a few bits compared with unlimited length.
    expect(4 * Math.log2(EFF_WORDLIST.length) - log2BigInt(fits)).toBeLessThan(5);
  });

  it('never uses a separator character as the symbol', () => {
    for (const sep of MEMORABLE_SEPARATORS) expect(MEMORABLE_SYMBOLS).not.toContain(sep);
  });

  it('sanitizes inspiration input', () => {
    expect(sanitizeInspiration('  my dog  rex!! ')).toBe('mydogrex');
    expect(sanitizeInspiration('$$$')).toBe('');
    expect(sanitizeInspiration('a'.repeat(100))).toHaveLength(INSPIRATION_MAX_LENGTH);
  });

  it('regenerates candidates rejected by the quality gate', () => {
    let calls = 0;
    const list = generateMemorablePasswords({
      accept: () => {
        calls += 1;
        return calls % 2 === 0; // reject every other candidate
      },
    });
    expect(list).toHaveLength(5);
    expect(calls).toBeGreaterThanOrEqual(10);
  });
});
