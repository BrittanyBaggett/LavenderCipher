/**
 * Crack-time scenarios.
 *
 * Each estimate is simply (estimated guesses) ÷ (guesses per second). The
 * guess count comes from the zxcvbn-ts model of how attackers order their
 * guesses. These are illustrations for comparison, NOT guarantees: real
 * attackers, hardware and site protections vary enormously.
 */

export interface AttackScenario {
  id: 'online-throttled' | 'online-unthrottled' | 'offline-slow' | 'offline-fast';
  label: string;
  description: string;
  guessesPerSecond: number;
  rateLabel: string;
}

export const ATTACK_SCENARIOS: readonly AttackScenario[] = [
  {
    id: 'online-throttled',
    label: 'Online, rate-limited',
    description: 'Guessing through a login page that limits or slows down repeated attempts.',
    guessesPerSecond: 100 / 3600,
    rateLabel: '100 guesses per hour',
  },
  {
    id: 'online-unthrottled',
    label: 'Online, no rate limit',
    description: 'Guessing through a login page or service that never blocks repeated attempts.',
    guessesPerSecond: 10,
    rateLabel: '10 guesses per second',
  },
  {
    id: 'offline-slow',
    label: 'Offline, slow hash',
    description:
      'An attacker has stolen a password database protected with a slow, salted hash such as bcrypt, scrypt or Argon2.',
    guessesPerSecond: 1e4,
    rateLabel: '10 thousand guesses per second',
  },
  {
    id: 'offline-fast',
    label: 'Offline, fast hash',
    description:
      'An attacker has stolen a database protected with a fast hash such as MD5, SHA-1 or NTLM and uses GPU cracking hardware.',
    guessesPerSecond: 1e11,
    rateLabel: '100 billion guesses per second',
  },
];

export interface ScenarioEstimate extends AttackScenario {
  seconds: number;
  display: string;
}

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const YEAR = 365.25 * DAY;
const MONTH = YEAR / 12;

function plural(n: number, unit: string): string {
  return `${n} ${unit}${n === 1 ? '' : 's'}`;
}

/** Human-readable duration, rounded for readability. */
export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds)) return 'Longer than the age of the universe';
  if (seconds < 1) return 'Instantly';
  if (seconds < MINUTE) return plural(Math.round(seconds), 'second');
  if (seconds < HOUR) return plural(Math.round(seconds / MINUTE), 'minute');
  if (seconds < DAY) return plural(Math.round(seconds / HOUR), 'hour');
  if (seconds < MONTH) return plural(Math.round(seconds / DAY), 'day');
  if (seconds < YEAR) return plural(Math.round(seconds / MONTH), 'month');
  const years = seconds / YEAR;
  if (years < 1000) return plural(Math.round(years), 'year');
  if (years < 1e6) return `${Math.round(years / 1e3)} thousand years`;
  if (years < 1e9) return `${Math.round(years / 1e6)} million years`;
  if (years < 1e12) return `${Math.round(years / 1e9)} billion years`;
  return 'Trillions of years or more';
}

export function estimateScenarios(guesses: number): ScenarioEstimate[] {
  return ATTACK_SCENARIOS.map((s) => {
    const seconds = guesses / s.guessesPerSecond;
    return { ...s, seconds, display: formatDuration(seconds) };
  });
}
