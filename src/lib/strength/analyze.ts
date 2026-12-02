/**
 * Turns a zxcvbn-ts result into LavenderCipher's rating, a personalized list
 * of weaknesses, and actionable recommendations.
 *
 * This module is pure (no DOM, no network) so it can be unit-tested in Node.
 */
import type {
  DateMatch,
  DictionaryMatch,
  L33tMatch,
  MatchExtended,
  RepeatMatch,
  SequenceMatch,
  SpatialMatch,
  ZxcvbnResult,
} from '@zxcvbn-ts/core';
import { estimateScenarios, type ScenarioEstimate } from './crackTime';

export type RatingId = 'very-weak' | 'weak' | 'moderate' | 'strong' | 'very-strong';

export interface Rating {
  id: RatingId;
  level: 0 | 1 | 2 | 3 | 4;
  label: string;
  summary: string;
}

export const RATINGS: readonly Rating[] = [
  { id: 'very-weak', level: 0, label: 'Very Weak', summary: 'Could be guessed almost instantly.' },
  { id: 'weak', level: 1, label: 'Weak', summary: 'Would fall quickly if a site’s password database leaked.' },
  {
    id: 'moderate',
    level: 2,
    label: 'Moderate',
    summary: 'Holds up against online guessing, but is vulnerable to offline attacks.',
  },
  { id: 'strong', level: 3, label: 'Strong', summary: 'Resists online attacks and most offline attacks.' },
  {
    id: 'very-strong',
    level: 4,
    label: 'Very Strong',
    summary: 'Highly resistant to known practical attacks.',
  },
];

/**
 * Minimum log10(estimated guesses) for levels 1–4. Stricter than zxcvbn's own
 * 0–4 score, whose top band begins at 10^10 guesses: about 0.1 seconds for a
 * modern GPU against a fast hash. Documented on /security/.
 */
export const RATING_THRESHOLDS = [6, 10, 14, 18] as const;

export const SHORT_PASSWORD_CAP_LENGTH = 8;

export type Severity = 'high' | 'medium' | 'low';

export interface Issue {
  id: string;
  severity: Severity;
  title: string;
  detail: string;
}

export interface Analysis {
  length: number;
  rating: Rating;
  guesses: number;
  guessesLog10: number;
  scenarios: ScenarioEstimate[];
  issues: Issue[];
  suggestions: string[];
  positives: string[];
  characterTypes: { upper: boolean; lower: boolean; digits: boolean; symbols: boolean; other: boolean };
  cappedReason?: string;
}

export function ratingForLog10(log10: number): Rating {
  let level = 0;
  RATING_THRESHOLDS.forEach((t, i) => {
    if (log10 >= t) level = i + 1;
  });
  return RATINGS[level]!;
}

const q = (s: string) => `“${s}”`;

const SEQUENCE_NAMES: Record<string, string> = {
  lower: 'letters',
  upper: 'letters',
  digits: 'numbers',
  unicode: 'characters',
};

/** Issues that are merged into one entry listing every matching fragment. */
interface RawIssue extends Issue {
  token?: string;
}

const listTokens = (tokens: string[]) => {
  const quoted = tokens.map(q);
  if (quoted.length <= 2) return quoted.join(' and ');
  return `${quoted.slice(0, -1).join(', ')} and ${quoted[quoted.length - 1]}`;
};

function groupedIssue(id: string, tokens: string[]): Issue {
  const many = tokens.length > 1;
  switch (id) {
    case 'common-fragment':
      return {
        id,
        severity: 'medium',
        title: many ? 'Contains common passwords' : 'Contains a common password',
        detail: `${listTokens(tokens)} ${many ? 'appear' : 'appears'} in lists of the most-used passwords. Attackers combine these in their guesses.`,
      };
    case 'name':
      return {
        id,
        severity: 'medium',
        title: many ? 'Contains common names' : 'Contains a common name',
        detail: `${listTokens(tokens)} ${many ? 'match common names' : 'matches a common name'}. Names are among the first things attackers guess.`,
      };
    default:
      return {
        id,
        severity: 'low',
        title: many ? 'Contains common words' : 'Contains a common word',
        detail: `${listTokens(tokens)} ${many ? 'are common words' : 'is a common word'}. Words only make a strong password when they’re chosen at random and there are enough of them (five or more).`,
      };
  }
}

const GROUPED_IDS = new Set(['common-fragment', 'name', 'dictionary-word']);
const WORD_IDS = new Set(['common-fragment', 'dictionary-word']);

function matchIssues(match: MatchExtended, password: string): RawIssue[] {
  const issues: RawIssue[] = [];
  const whole = match.token.length === password.length;

  switch (match.pattern) {
    case 'dictionary': {
      const m = match as DictionaryMatch | L33tMatch;
      if (m.dictionaryName === 'passwords' && whole) {
        issues.push({
          id: 'common-password',
          severity: 'high',
          title: 'This is a commonly used password',
          detail: `${q(m.token)} appears in lists of the most-used passwords${
            m.rank <= 1000 ? ' (in the top 1,000)' : ''
          }. Attackers try these first.`,
        });
      } else if (m.dictionaryName === 'passwords' && m.rank <= 10_000 && m.token.length >= 4) {
        issues.push({ id: 'common-fragment', severity: 'medium', title: '', detail: '', token: m.token });
      } else if (m.dictionaryName === 'firstnames' || m.dictionaryName === 'lastnames') {
        issues.push({ id: 'name', severity: 'medium', title: '', detail: '', token: m.token });
      } else if (m.dictionaryName === 'userInputs') {
        issues.push({
          id: 'user-input',
          severity: 'high',
          title: 'Contains information you entered',
          detail: `${q(m.token)} matches text you provided, so someone who knows you could guess it.`,
        });
      } else {
        issues.push({ id: 'dictionary-word', severity: 'low', title: '', detail: '', token: m.token });
      }
      if (m.l33t) {
        const subs = ((m as L33tMatch).subs ?? [])
          .map((s) => `${s.substitution} for ${s.letter}`)
          .join(', ');
        issues.push({
          id: 'l33t',
          severity: 'medium',
          title: 'Predictable character substitutions',
          detail: `${q(m.token)} is ${q(m.matchedWord)} with look-alike swaps${
            subs ? ` (${subs})` : ''
          }. Cracking tools try these swaps automatically, so they add very little strength.`,
        });
      }
      if (m.reversed) {
        issues.push({
          id: 'reversed',
          severity: 'low',
          title: 'Reversed word',
          detail: `${q(m.token)} is ${q(m.matchedWord)} spelled backwards. Attackers try reversed words too.`,
        });
      }
      break;
    }
    case 'spatial': {
      const m = match as SpatialMatch;
      const keypad = m.graph.toLowerCase().includes('keypad');
      issues.push({
        id: 'keyboard',
        severity: 'high',
        title: 'Keyboard pattern',
        detail: `${q(m.token)} follows ${keypad ? 'a number-pad' : 'a keyboard'} pattern. Patterns like this are on every attacker’s list.`,
      });
      break;
    }
    case 'repeat': {
      const m = match as RepeatMatch;
      const base = Array.isArray(m.baseToken) ? m.baseToken.join('') : m.baseToken;
      issues.push({
        id: 'repeat',
        severity: 'medium',
        title: 'Repeated characters',
        detail: `${q(m.token)} repeats ${q(base)} ${m.repeatCount} times. Repetition adds length but very little strength.`,
      });
      break;
    }
    case 'sequence': {
      const m = match as SequenceMatch;
      issues.push({
        id: 'sequence',
        severity: 'high',
        title: 'Predictable sequence',
        detail: `${q(m.token)} is ${m.ascending ? 'a' : 'a reverse'} sequence of ${
          SEQUENCE_NAMES[m.sequenceName] ?? 'characters'
        }. Sequences are guessed early.`,
      });
      break;
    }
    case 'regex': {
      if (match.regexName === 'recentYear') {
        issues.push({
          id: 'year',
          severity: 'medium',
          title: 'Contains a year',
          detail: `${q(match.token)} looks like a year. Birth years, graduation years and the current year are common guesses.`,
        });
      }
      break;
    }
    case 'date': {
      const m = match as DateMatch;
      issues.push({
        id: 'date',
        severity: 'medium',
        title: 'Contains a date',
        detail: `${q(m.token)} looks like a date. Birthdays and anniversaries are easy to find and easy to guess.`,
      });
      break;
    }
    default:
      break;
  }
  return issues;
}

const PREDICTABLE_STRUCTURE = /^[A-Z]?[a-z]+[0-9]{1,4}[!@#$%^&*?.]{0,2}$/;

function characterTypes(password: string) {
  return {
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    digits: /[0-9]/.test(password),
    symbols: /[\x21-\x2F\x3A-\x40\x5B-\x60\x7B-\x7E ]/.test(password),
    other: /[^\x20-\x7E]/.test(password),
  };
}

export function analyzePassword(password: string, result: ZxcvbnResult): Analysis {
  const length = Array.from(password).length;
  const types = characterTypes(password);
  const typeCount = Object.values(types).filter(Boolean).length;

  // Rating, with a hard cap for very short passwords.
  let rating = ratingForLog10(result.guessesLog10);
  let cappedReason: string | undefined;
  if (length < SHORT_PASSWORD_CAP_LENGTH && rating.level > 1) {
    rating = RATINGS[1]!;
    cappedReason = `Capped at “Weak” because it is shorter than ${SHORT_PASSWORD_CAP_LENGTH} characters.`;
  }

  // Personalized issues from the matched patterns, de-duplicated and grouped.
  const issues: Issue[] = [];
  const seen = new Set<string>();
  const groups = new Map<string, string[]>();
  for (const match of result.sequence) {
    for (const issue of matchIssues(match, password)) {
      if (GROUPED_IDS.has(issue.id) && issue.token) {
        const tokens = groups.get(issue.id) ?? [];
        if (!tokens.includes(issue.token)) tokens.push(issue.token);
        groups.set(issue.id, tokens);
        continue;
      }
      const key = `${issue.id}:${issue.detail}`;
      if (!seen.has(key)) {
        seen.add(key);
        issues.push(issue);
      }
    }
  }
  // Words inside an already-strong passphrase are expected, not a weakness.
  const wordBased = [...groups.keys()].some((id) => WORD_IDS.has(id));
  for (const [id, tokens] of groups) {
    if (rating.level >= 3 && WORD_IDS.has(id)) continue;
    issues.push(groupedIssue(id, tokens));
  }

  // Whole-password checks.
  if (length < SHORT_PASSWORD_CAP_LENGTH) {
    issues.unshift({
      id: 'too-short',
      severity: 'high',
      title: 'Too short',
      detail: `It’s only ${length} character${length === 1 ? '' : 's'}. Short passwords can be tried exhaustively. Aim for at least 15 characters.`,
    });
  } else if (length < 12) {
    issues.unshift({
      id: 'short',
      severity: 'medium',
      title: 'On the short side',
      detail: `At ${length} characters, there isn’t much room for randomness. Length is the most reliable way to add strength. Aim for 15 or more.`,
    });
  }
  if (/^\d+$/.test(password)) {
    issues.push({
      id: 'digits-only',
      severity: 'high',
      title: 'Numbers only',
      detail: 'Each character has only 10 possibilities, and number-only passwords are often dates or PINs.',
    });
  }
  if (PREDICTABLE_STRUCTURE.test(password)) {
    issues.push({
      id: 'structure',
      severity: 'medium',
      title: 'Predictable structure',
      detail:
        'A word followed by numbers and maybe a symbol at the end is the most common way people meet password rules, so cracking tools try this shape early.',
    });
  }
  if (/^\s|\s$/.test(password)) {
    issues.push({
      id: 'edge-space',
      severity: 'low',
      title: 'Starts or ends with a space',
      detail: 'Some sites quietly trim spaces at the start or end, which can lock you out.',
    });
  }

  // Actionable recommendations, driven by what was found.
  const ids = new Set(issues.map((i) => i.id));
  const suggestions: string[] = [];
  if (rating.level < 3 || length < 15) {
    suggestions.push(
      'Make it longer. Length adds strength faster than anything else. Aim for 15+ characters, or a passphrase of 5–6 random words.',
    );
  }
  if (ids.has('common-password') || ids.has('common-fragment') || ids.has('dictionary-word')) {
    suggestions.push(
      'Don’t build a password around one word or a known password. Several unrelated, randomly chosen words are far stronger.',
    );
  }
  if (ids.has('l33t')) {
    suggestions.push(
      'Don’t rely on swapping letters for look-alikes (like @ for a or 0 for o). Attackers try those swaps automatically.',
    );
  }
  if (ids.has('keyboard') || ids.has('sequence') || ids.has('repeat')) {
    suggestions.push('Avoid keyboard patterns, sequences (abc, 123) and repeated characters.');
  }
  if (ids.has('name') || ids.has('date') || ids.has('year') || ids.has('user-input')) {
    suggestions.push(
      'Leave out names, birthdays, years and other personal details. They’re often public or easy to find.',
    );
  }
  if (ids.has('structure')) {
    suggestions.push(
      'Don’t just add numbers or a symbol to the end of a word. Let a generator pick every character, or use random words.',
    );
  }
  if (rating.level < 3) {
    suggestions.push('Use the LavenderCipher generators to create a strong password or passphrase instantly.');
  }
  suggestions.push('Use a different password for every account. A password manager makes this practical.');
  if (rating.level >= 3) {
    suggestions.push('Turn on multifactor authentication (MFA) wherever it’s offered, even for strong passwords.');
  }

  const positives: string[] = [];
  if (length >= 15) positives.push(`Good length (${length} characters).`);
  if (issues.length === 0 && rating.level >= 3 && !wordBased) {
    positives.push('No common words, names, dates, sequences or keyboard patterns detected.');
  }
  if (wordBased && rating.level >= 3) {
    positives.push('Built from several words, which works well when the words are random and there are enough of them.');
  }
  if (typeCount >= 3 && rating.level >= 2) positives.push('Mixes several types of characters.');

  const severityOrder: Record<Severity, number> = { high: 0, medium: 1, low: 2 };
  issues.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  return {
    length,
    rating,
    guesses: result.guesses,
    guessesLog10: result.guessesLog10,
    scenarios: estimateScenarios(result.guesses),
    issues,
    suggestions,
    positives,
    characterTypes: types,
    cappedReason,
  };
}
