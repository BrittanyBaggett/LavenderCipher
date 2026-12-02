import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  resetRandomPool,
  secureRandomInt,
  secureShuffle,
  securePick,
  secureRandomString,
} from '../../src/lib/crypto/random';

describe('secureRandomInt', () => {
  afterEach(() => vi.restoreAllMocks());

  it('returns integers within [0, max)', () => {
    for (const max of [1, 2, 3, 7, 10, 62, 94, 7776, 2 ** 31 + 1]) {
      for (let i = 0; i < 200; i += 1) {
        const v = secureRandomInt(max);
        expect(Number.isInteger(v)).toBe(true);
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThan(max);
      }
    }
  });

  it('rejects invalid bounds', () => {
    expect(() => secureRandomInt(0)).toThrow(RangeError);
    expect(() => secureRandomInt(-5)).toThrow(RangeError);
    expect(() => secureRandomInt(2.5)).toThrow(RangeError);
    expect(() => secureRandomInt(2 ** 33)).toThrow(RangeError);
  });

  it('is approximately uniform (chi-square test, 94 buckets)', () => {
    const max = 94;
    const samples = 188_000;
    const counts = new Array<number>(max).fill(0);
    for (let i = 0; i < samples; i += 1) counts[secureRandomInt(max)]! += 1;
    const expected = samples / max;
    const chi2 = counts.reduce((sum, c) => sum + (c - expected) ** 2 / expected, 0);
    // df = 93; the 99.99th percentile is ~150. A biased generator fails this badly.
    expect(chi2).toBeLessThan(150);
  });

  it('uses rejection sampling: values in the biased tail are discarded', () => {
    // max = 3: limit = 2^32 - (2^32 % 3) = 0xFFFFFFFF. Values >= limit must be rejected.
    resetRandomPool();
    const spy = vi.spyOn(globalThis.crypto, 'getRandomValues');
    spy.mockImplementation(<T extends ArrayBufferView | null>(arr: T): T => {
      const view = arr as unknown as Uint32Array;
      view.fill(1);
      view[0] = 0xffffffff;
      view[1] = 0xffffffff;
      view[2] = 5;
      return arr;
    });
    // Both 0xFFFFFFFF values are rejected; 5 % 3 === 2 is the first accepted value.
    expect(secureRandomInt(3)).toBe(2);
    resetRandomPool();
  });

  it('never calls Math.random', () => {
    const spy = vi.spyOn(Math, 'random');
    for (let i = 0; i < 1000; i += 1) secureRandomInt(100);
    secureShuffle([1, 2, 3, 4, 5]);
    securePick(['a', 'b']);
    secureRandomString(['x', 'y', 'z'], 50);
    expect(spy).not.toHaveBeenCalled();
  });
});

describe('secureShuffle / securePick', () => {
  it('shuffle keeps all elements and does not mutate input', () => {
    const input = Array.from({ length: 50 }, (_, i) => i);
    const copy = input.slice();
    const out = secureShuffle(input);
    expect(input).toEqual(copy);
    expect(out.slice().sort((a, b) => a - b)).toEqual(copy);
  });

  it('pick throws on an empty list', () => {
    expect(() => securePick([])).toThrow();
  });
});
