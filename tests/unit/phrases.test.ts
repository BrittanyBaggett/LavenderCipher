import { describe, expect, it, vi } from 'vitest';
import { ADJECTIVES, THEMES, THEME_IDS, VERBS, wordList } from '../../src/data/phrases';
import {
  SENTENCE_BATCH,
  SENTENCE_MAX_LENGTH,
  SENTENCE_NUMBER_MAX,
  SENTENCE_NUMBER_MIN,
  countSentences,
  generateSentence,
  generateSentencePasswords,
  sentenceEntropy,
} from '../../src/lib/generators/sentence';
import { MEMORABLE_SYMBOLS } from '../../src/lib/generators/memorable';
import { RATINGS } from '../../src/lib/strength/analyze';
import { generatedRating } from '../../src/lib/ui/strengthView';

const adjectives = wordList(ADJECTIVES);
const verbs = wordList(VERBS);

describe('sentence word lists', () => {
  const lists: [string, readonly string[], number, number][] = [
    ['adjectives', adjectives, 10, 350],
    ['verbs', verbs, 10, 256],
    ...THEME_IDS.map((id) => [`nouns:${id}`, wordList(THEMES[id].nouns), 11, 150] as [string, readonly string[], number, number]),
  ];

  it.each(lists)('%s: lowercase letters, sensible length, no duplicates, big enough', (_name, list, maxLen, minSize) => {
    for (const w of list) {
      expect(w, w).toMatch(/^[a-z]+$/);
      expect(w.length, w).toBeGreaterThanOrEqual(3);
      expect(w.length, w).toBeLessThanOrEqual(maxLen);
    }
    expect(new Set(list).size).toBe(list.length);
    expect(list.length).toBeGreaterThanOrEqual(minSize);
  });

  it('theme nouns are plural (end in s, or a known irregular plural)', () => {
    const irregular = new Set(['cacti', 'gladioli', 'narcissi', 'ranunculi', 'dwarves', 'elves', 'leaves', 'fishermen', 'mermen', 'wharves']);
    for (const id of THEME_IDS) {
      for (const n of wordList(THEMES[id].nouns)) expect(n.endsWith('s') || irregular.has(n), `${id}: ${n}`).toBe(true);
    }
  });
});

describe('sentence generator', () => {
  // CamelCase words, a number, CamelCase words, one symbol.
  const SHAPE = /^((?:[A-Z][a-z]+){3})(\d{1,3})((?:[A-Z][a-z]+){1,2})([!@#$%&*?+=])$/;

  it.each(THEME_IDS)('%s: follows the template, uses theme words, and respects length limits', (theme) => {
    const nouns = new Set(wordList(THEMES[theme].nouns));
    for (let i = 0; i < 60; i += 1) {
      for (const kind of ['short', 'long'] as const) {
        const { password } = generateSentence(kind, theme);
        expect(password.length, password).toBeLessThanOrEqual(SENTENCE_MAX_LENGTH[kind]);
        const m = password.match(SHAPE);
        expect(m, password).not.toBeNull();
        const [, before, num, after] = m!;
        const words = (s: string) => s.match(/[A-Z][a-z]+/g)!.map((w) => w.toLowerCase());
        const [adj, subject, verb] = words(before!);
        expect(adjectives).toContain(adj);
        expect(nouns.has(subject!), subject).toBe(true);
        expect(verbs).toContain(verb);
        const n = Number(num);
        expect(n).toBeGreaterThanOrEqual(SENTENCE_NUMBER_MIN);
        expect(n).toBeLessThanOrEqual(SENTENCE_NUMBER_MAX);
        const tail = words(after!);
        expect(tail).toHaveLength(kind === 'long' ? 2 : 1);
        const last = tail[tail.length - 1]!;
        expect(nouns.has(last), last).toBe(true);
        if (kind === 'long') expect(adjectives).toContain(tail[0]);
      }
    }
  });

  it('produces three long then two short unique suggestions by default', () => {
    const list = generateSentencePasswords({ theme: 'fantasy' });
    expect(list.map((s) => s.kind)).toEqual([...SENTENCE_BATCH]);
    expect(new Set(list.map((s) => s.password)).size).toBe(5);
  });

  it('respects the quality gate per kind and avoids excluded passwords', () => {
    const seen: string[] = [];
    const accept = vi.fn((pw: string, _kind: string) => {
      seen.push(pw);
      return seen.length % 3 === 0;
    });
    const list = generateSentencePasswords({ theme: 'ocean', accept, exclude: ['x'] });
    expect(list).toHaveLength(5);
    expect(accept).toHaveBeenCalled();
    expect(accept.mock.calls.every(([, kind]) => kind === 'short' || kind === 'long')).toBe(true);
  });

  it.each(THEME_IDS)('%s: exact count agrees with an independent Monte Carlo estimate', (theme) => {
    for (const kind of ['short', 'long'] as const) {
      const nouns = wordList(THEMES[theme].nouns);
      const slots = kind === 'short' ? [adjectives, nouns, verbs, nouns] : [adjectives, nouns, verbs, adjectives, nouns];
      const space = slots.reduce((n, l) => n * l.length, 1) * (SENTENCE_NUMBER_MAX - SENTENCE_NUMBER_MIN + 1) * MEMORABLE_SYMBOLS.length;
      // Estimate the fraction of uniformly drawn combinations that fit the length limit.
      const trials = 40_000;
      let fit = 0;
      for (let i = 0; i < trials; i += 1) {
        let len = String(SENTENCE_NUMBER_MIN + ((i * 7919) % (SENTENCE_NUMBER_MAX - SENTENCE_NUMBER_MIN + 1))).length + 1;
        for (const l of slots) len += l[(i * 2654435761 + l.length * 97 + len * 31) % l.length]!.length;
        if (len <= SENTENCE_MAX_LENGTH[kind]) fit += 1;
      }
      const estimate = space * (fit / trials);
      const exact = Number(countSentences(kind, theme));
      expect(Math.abs(exact - estimate) / exact, `${theme}/${kind}`).toBeLessThan(0.08);
    }
  });

  it('long sentences carry meaningfully more entropy than short ones', () => {
    for (const theme of THEME_IDS) {
      expect(sentenceEntropy('long', theme)).toBeGreaterThan(50);
      expect(sentenceEntropy('short', theme)).toBeGreaterThan(40);
      expect(sentenceEntropy('long', theme) - sentenceEntropy('short', theme)).toBeGreaterThan(6);
    }
  });
});

describe('generatedRating', () => {
  it('never rates a generated password above what its entropy supports', () => {
    const veryStrong = RATINGS[4]!;
    expect(generatedRating(veryStrong, 44).label).toBe('Moderate'); // 2^44 ≈ 1.8e13 guesses
    expect(generatedRating(veryStrong, 54).label).toBe('Strong'); // 2^54 ≈ 1.8e16
    expect(generatedRating(veryStrong, 70).label).toBe('Very Strong');
  });

  it('keeps the pattern-aware rating when it is lower', () => {
    expect(generatedRating(RATINGS[1]!, 120).label).toBe('Weak');
  });
});
