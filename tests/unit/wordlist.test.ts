import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { EFF_WORDLIST, BITS_PER_WORD } from '../../src/lib/wordlist';

describe('EFF Large Wordlist', () => {
  it('is the unmodified EFF file (pinned SHA-256)', () => {
    const bytes = readFileSync(join(__dirname, '..', '..', 'src', 'data', 'eff_large_wordlist.txt'));
    expect(createHash('sha256').update(bytes).digest('hex').toUpperCase()).toBe(
      'ADDD35536511597A02FA0A9FF1E5284677B8883B83E986E43F15A3DB996B903E',
    );
  });

  it('has 7,776 unique words (≈12.925 bits each)', () => {
    expect(EFF_WORDLIST).toHaveLength(7776);
    expect(new Set(EFF_WORDLIST).size).toBe(7776);
    expect(BITS_PER_WORD).toBeCloseTo(12.925, 3);
  });
});
