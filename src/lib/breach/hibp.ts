/**
 * Have I Been Pwned "Pwned Passwords" check using the k-anonymity range API.
 *
 * 1. The password is hashed with SHA-1 locally (Web Crypto API).
 * 2. ONLY the first 5 hex characters of the hash are sent to HIBP.
 * 3. HIBP returns every hash suffix that starts with that prefix (hundreds),
 *    plus random padding entries (count 0) because we send `Add-Padding: true`.
 * 4. The suffix is compared locally. The plaintext password and the full hash
 *    never leave the browser.
 *
 * API docs: https://haveibeenpwned.com/API/v3#PwnedPasswords
 * This function must only run when the user explicitly asks for a check.
 */

export const HIBP_ORIGIN = 'https://api.pwnedpasswords.com';
export const HIBP_RANGE_URL = `${HIBP_ORIGIN}/range/`;
export const HIBP_TIMEOUT_MS = 10_000;

export interface BreachResult {
  found: boolean;
  /** Times this password appears in HIBP's breach corpus (0 if not found). */
  count: number;
}

export type BreachErrorKind = 'unsupported' | 'network' | 'http' | 'timeout' | 'parse';

export class BreachCheckError extends Error {
  constructor(
    public readonly kind: BreachErrorKind,
    message: string,
  ) {
    super(message);
    this.name = 'BreachCheckError';
  }
}

/** Uppercase hex SHA-1 of the UTF-8 encoded input. */
export async function sha1Hex(input: string): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new BreachCheckError('unsupported', 'This browser does not support the Web Crypto API.');
  }
  const digest = await subtle.digest('SHA-1', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

export function splitHash(hash: string): { prefix: string; suffix: string } {
  if (!/^[0-9A-F]{40}$/.test(hash)) throw new BreachCheckError('parse', 'Invalid SHA-1 hash.');
  return { prefix: hash.slice(0, 5), suffix: hash.slice(5) };
}

/**
 * Finds `suffix` in a range response ("SUFFIX:COUNT" per line) and returns its
 * count. Padding entries have a count of 0 and are treated as "not found".
 */
export function findSuffixCount(body: string, suffix: string): number {
  const target = suffix.toUpperCase();
  for (const rawLine of body.split('\n')) {
    const line = rawLine.trim();
    if (!line) continue;
    const sep = line.indexOf(':');
    if (sep !== 35) continue; // malformed; SHA-1 suffixes are always 35 hex chars
    if (line.slice(0, sep).toUpperCase() === target) {
      const count = Number.parseInt(line.slice(sep + 1), 10);
      return Number.isFinite(count) && count > 0 ? count : 0;
    }
  }
  return 0;
}

export interface CheckOptions {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export async function checkPasswordBreach(
  password: string,
  { fetchImpl = globalThis.fetch?.bind(globalThis), timeoutMs = HIBP_TIMEOUT_MS }: CheckOptions = {},
): Promise<BreachResult> {
  if (!password) throw new BreachCheckError('parse', 'Enter a password to check.');
  if (!fetchImpl) throw new BreachCheckError('unsupported', 'This browser cannot make network requests.');

  const { prefix, suffix } = splitHash(await sha1Hex(password));
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetchImpl(`${HIBP_RANGE_URL}${prefix}`, {
      method: 'GET',
      headers: { 'Add-Padding': 'true' },
      cache: 'no-store',
      credentials: 'omit',
      mode: 'cors',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      signal: controller.signal,
    });
  } catch (err) {
    if (controller.signal.aborted) {
      throw new BreachCheckError('timeout', 'The breach database took too long to respond. Please try again.');
    }
    throw new BreachCheckError(
      'network',
      'Couldn’t reach the breach database. Check your connection or try again later.',
    );
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw new BreachCheckError(
      'http',
      response.status === 429
        ? 'Too many checks in a short time. Please wait a moment and try again.'
        : `The breach database returned an error (HTTP ${response.status}). Please try again later.`,
    );
  }

  const count = findSuffixCount(await response.text(), suffix);
  return { found: count > 0, count };
}
