/** Character sets used by the random password generator. All ASCII. */

export const UPPERCASE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const LOWERCASE = 'abcdefghijklmnopqrstuvwxyz';
export const DIGITS = '0123456789';
/**
 * Symbols accepted by almost every website. Quotes, backslash, backtick and
 * space are left out because some sites and command lines handle them badly.
 */
export const SYMBOLS = '!@#$%^&*()-_=+[]{};:,.<>/?~';
/** Characters that are easy to confuse with one another in many fonts. */
export const AMBIGUOUS = 'Il1|O0o';

export type CharClass = 'upper' | 'lower' | 'digits' | 'symbols';

export const CHAR_CLASSES: Record<CharClass, { label: string; chars: string }> = {
  upper: { label: 'Uppercase (A–Z)', chars: UPPERCASE },
  lower: { label: 'Lowercase (a–z)', chars: LOWERCASE },
  digits: { label: 'Numbers (0–9)', chars: DIGITS },
  symbols: { label: 'Symbols (!@#…)', chars: SYMBOLS },
};
