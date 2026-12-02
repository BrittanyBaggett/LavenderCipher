/**
 * Cryptographically secure, unbiased random helpers built on the Web Crypto API.
 *
 * Every security-sensitive random choice on LavenderCipher goes through this
 * module. `Math.random()` is never used: it is not cryptographically secure,
 * and an automated test (tests/unit/no-math-random.test.ts) fails the build if
 * it appears anywhere in `src/`.
 */

const UINT32_RANGE = 0x1_0000_0000; // 2^32

function getCrypto(): Crypto {
  const c = globalThis.crypto;
  if (!c || typeof c.getRandomValues !== 'function') {
    throw new Error(
      'Secure random number generation (Web Crypto API) is not available in this browser.',
    );
  }
  return c;
}

/** Number of 32-bit values requested from the CSPRNG at a time. */
const POOL_SIZE = 256;
let pool = new Uint32Array(POOL_SIZE);
let poolIndex = POOL_SIZE;

function nextUint32(): number {
  if (poolIndex >= POOL_SIZE) {
    pool = new Uint32Array(POOL_SIZE);
    getCrypto().getRandomValues(pool);
    poolIndex = 0;
  }
  const value = pool[poolIndex]!;
  // Overwrite consumed values so they don't linger in the pool.
  pool[poolIndex] = 0;
  poolIndex += 1;
  return value;
}

/** Discards any buffered random values. Used by tests and after sensitive operations. */
export function resetRandomPool(): void {
  pool.fill(0);
  poolIndex = POOL_SIZE;
}

/**
 * Returns a uniformly distributed integer in the range [0, max).
 *
 * Uses rejection sampling: 32-bit values at or above the largest multiple of
 * `max` are discarded, so `value % max` has no modulo bias.
 */
export function secureRandomInt(max: number): number {
  if (!Number.isInteger(max) || max <= 0 || max > UINT32_RANGE) {
    throw new RangeError(`secureRandomInt: max must be an integer in [1, 2^32], got ${max}`);
  }
  if (max === 1) return 0;
  const limit = UINT32_RANGE - (UINT32_RANGE % max);
  for (;;) {
    const value = nextUint32();
    if (value < limit) return value % max;
  }
}

/** Picks one element uniformly at random. */
export function securePick<T>(items: readonly T[]): T {
  if (items.length === 0) throw new RangeError('securePick: cannot pick from an empty list');
  return items[secureRandomInt(items.length)]!;
}

/** Returns a new array with the elements in uniformly random order (Fisher–Yates). */
export function secureShuffle<T>(items: readonly T[]): T[] {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = secureRandomInt(i + 1);
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

/** Builds a string of `length` characters, each picked uniformly from `alphabet`. */
export function secureRandomString(alphabet: readonly string[], length: number): string {
  let out = '';
  for (let i = 0; i < length; i += 1) out += securePick(alphabet);
  return out;
}
