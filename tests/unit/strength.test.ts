import { beforeAll, describe, expect, it } from 'vitest';
import { loadEstimator, type Estimator } from '../../src/lib/strength/estimator';
import { analyzePassword, ratingForLog10, RATING_THRESHOLDS } from '../../src/lib/strength/analyze';
import { formatDuration, estimateScenarios, ATTACK_SCENARIOS } from '../../src/lib/strength/crackTime';

let estimate: Estimator;
beforeAll(async () => {
  estimate = await loadEstimator();
});

const analyze = (pw: string) => analyzePassword(pw, estimate(pw));
const ids = (pw: string) => analyze(pw).issues.map((i) => i.id);

describe('rating', () => {
  it('maps guess counts to five ratings', () => {
    expect(ratingForLog10(2).label).toBe('Very Weak');
    expect(ratingForLog10(RATING_THRESHOLDS[0]).label).toBe('Weak');
    expect(ratingForLog10(RATING_THRESHOLDS[1]).label).toBe('Moderate');
    expect(ratingForLog10(RATING_THRESHOLDS[2]).label).toBe('Strong');
    expect(ratingForLog10(RATING_THRESHOLDS[3]).label).toBe('Very Strong');
  });

  it.each(['password', '123456', 'qwerty', 'iloveyou', 'P@ssw0rd', 'letmein1'])(
    'rates common password %s as Very Weak',
    (pw) => {
      expect(analyze(pw).rating.label).toBe('Very Weak');
    },
  );

  it('rates a long random password as Very Strong', () => {
    expect(analyze('v7#Qm2!xLp9@Rt4&Wz8^').rating.label).toBe('Very Strong');
  });

  it('rates a six-word random passphrase as Strong or better', () => {
    expect(analyze('crumpet-anchovy-skeletal-unbent-mascot-reveal').rating.level).toBeGreaterThanOrEqual(3);
  });

  it('caps very short passwords at Weak', () => {
    const a = analyze('x#9Lq!2');
    expect(a.rating.level).toBeLessThanOrEqual(1);
  });
});

describe('pattern detection and personalized feedback', () => {
  it('detects common passwords', () => expect(ids('password')).toContain('common-password'));
  it('detects predictable substitutions', () => expect(ids('P@ssw0rd')).toContain('l33t'));
  it('detects keyboard patterns', () => expect(ids('zxcvbnm,./')).toContain('keyboard'));
  it('detects repeated characters', () => expect(ids('aaaaaaaaaaaa')).toContain('repeat'));
  it('detects sequences', () => expect(ids('abcdefgh1234')).toContain('sequence'));
  it('detects dates', () => expect(ids('Monday14031992')).toEqual(expect.arrayContaining(['date'])));
  it('detects years', () => expect(ids('happydays2019')).toEqual(expect.arrayContaining(['year'])));
  it('detects names', () => expect(ids('jennifer')).toEqual(expect.arrayContaining(['common-password'])));
  it('detects dictionary words and common fragments', () => {
    const found = ids('elephantcarpet');
    expect(found.some((id) => id === 'dictionary-word' || id === 'common-fragment')).toBe(true);
  });

  it('groups word findings into one entry', () => {
    const a = analyze('elephantcarpet');
    const wordIssues = a.issues.filter((i) => i.id === 'common-fragment' || i.id === 'dictionary-word');
    expect(wordIssues).toHaveLength(1);
    expect(wordIssues[0]!.detail).toContain('elephant');
    expect(wordIssues[0]!.detail).toContain('carpet');
  });

  it('does not flag words as weaknesses in a strong random passphrase', () => {
    const a = analyze('crumpet-anchovy-skeletal-unbent-mascot-reveal');
    expect(a.issues.filter((i) => i.id === 'dictionary-word' || i.id === 'common-fragment')).toHaveLength(0);
    expect(a.positives.join(' ')).toMatch(/several words/);
  });
  it('detects the "Word123!" structure', () => expect(ids('Sunshine2024!')).toContain('structure'));
  it('flags short passwords', () => expect(ids('Zq8#')).toContain('too-short'));

  it('gives recommendations for weak passwords and none of the weak advice for strong ones', () => {
    const weak = analyze('P@ssw0rd');
    expect(weak.suggestions.join(' ')).toMatch(/longer/i);
    expect(weak.suggestions.join(' ')).toMatch(/look-alikes/i);
    const strong = analyze('v7#Qm2!xLp9@Rt4&Wz8^kD');
    expect(strong.suggestions.join(' ')).toMatch(/multifactor/i);
    expect(strong.issues).toHaveLength(0);
  });

  it('includes crack-time estimates for all four scenarios', () => {
    const a = analyze('correct horse');
    expect(a.scenarios.map((s) => s.id)).toEqual(ATTACK_SCENARIOS.map((s) => s.id));
    // Faster attacks always take less time.
    const secs = a.scenarios.map((s) => s.seconds);
    expect(secs[0]).toBeGreaterThan(secs[1]!);
    expect(secs[2]).toBeGreaterThan(secs[3]!);
  });
});

describe('formatDuration', () => {
  it('formats a range of durations', () => {
    expect(formatDuration(0.2)).toBe('Instantly');
    expect(formatDuration(1)).toBe('1 second');
    expect(formatDuration(90)).toBe('2 minutes');
    expect(formatDuration(3600 * 5)).toBe('5 hours');
    expect(formatDuration(86400 * 3)).toBe('3 days');
    expect(formatDuration(86400 * 365.25 * 40)).toBe('40 years');
    expect(formatDuration(86400 * 365.25 * 5e7)).toBe('50 million years');
    expect(formatDuration(1e40)).toBe('Trillions of years or more');
  });

  it('computes scenarios as guesses / rate', () => {
    const [throttled] = estimateScenarios(100);
    expect(throttled!.seconds).toBeCloseTo(3600, 6);
  });
});
