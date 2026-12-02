/**
 * Entropy helpers.
 *
 * Entropy here always describes the *generation method*: how many equally
 * likely outputs a generator could have produced. It only applies to passwords
 * created by a known random process. For passwords a person typed, use the
 * pattern-aware estimator in `lib/strength`, never these formulas.
 */

/** log2 of a positive BigInt, accurate to about 1e-15 relative error. */
export function log2BigInt(n: bigint): number {
  if (n <= 0n) throw new RangeError('log2BigInt: n must be positive');
  const bits = n.toString(2).length;
  if (bits <= 53) return Math.log2(Number(n));
  const shift = bits - 53;
  return Math.log2(Number(n >> BigInt(shift))) + shift;
}

/** Bits of entropy for `length` independent uniform picks from `poolSize` symbols. */
export function uniformEntropyBits(poolSize: number, length: number): number {
  if (poolSize <= 1 || length <= 0) return 0;
  return length * Math.log2(poolSize);
}

/**
 * Counts strings of `length` characters drawn from disjoint character classes
 * of the given sizes, where every class appears at least once. Uses
 * inclusion–exclusion with exact BigInt arithmetic.
 */
export function countStringsWithEveryClass(classSizes: readonly number[], length: number): bigint {
  const k = classSizes.length;
  const total = classSizes.reduce((a, b) => a + b, 0);
  let count = 0n;
  for (let mask = 0; mask < 1 << k; mask += 1) {
    let excluded = 0;
    let bitsSet = 0;
    for (let i = 0; i < k; i += 1) {
      if (mask & (1 << i)) {
        excluded += classSizes[i]!;
        bitsSet += 1;
      }
    }
    const term = BigInt(total - excluded) ** BigInt(length);
    count += bitsSet % 2 === 0 ? term : -term;
  }
  return count;
}

/** Plain-language description of an entropy figure, used beside the number. */
export function describeEntropy(bits: number): string {
  if (bits < 40) return 'Low: guessable with modest computing power';
  if (bits < 60) return 'Fair: fine where logins are rate-limited, weak against offline attacks';
  if (bits < 80) return 'Good: strong for most accounts';
  if (bits < 100) return 'Excellent: very strong, even against offline attacks';
  return 'Exceptional: far beyond what any known attack can search';
}

export function formatBits(bits: number): string {
  return `${bits < 10 ? bits.toFixed(1) : Math.round(bits)} bits`;
}
