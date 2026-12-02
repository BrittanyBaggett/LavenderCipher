import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import {
  BreachCheckError,
  HIBP_RANGE_URL,
  checkPasswordBreach,
  findSuffixCount,
  sha1Hex,
  splitHash,
} from '../../src/lib/breach/hibp';

// SHA-1("password") — a well-known test vector.
const PASSWORD_SHA1 = '5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8';

function mockFetch(body: string, status = 200) {
  return vi.fn(async (_url: string | URL | Request, _init?: RequestInit) => new Response(body, { status }));
}

describe('hashing', () => {
  it('computes uppercase SHA-1 locally', async () => {
    expect(await sha1Hex('password')).toBe(PASSWORD_SHA1);
  });

  it('splits into a 5-char prefix and 35-char suffix', () => {
    const { prefix, suffix } = splitHash(PASSWORD_SHA1);
    expect(prefix).toBe('5BAA6');
    expect(suffix).toHaveLength(35);
    expect(prefix + suffix).toBe(PASSWORD_SHA1);
  });
});

describe('findSuffixCount', () => {
  const suffix = PASSWORD_SHA1.slice(5);
  it('finds a matching suffix and its count', () => {
    const body = `0018A45C4D1DEF81644B54AB7F969B88D65:1\r\n${suffix}:9659365\r\n00D4F6E8FA6EECAD2A3AA415EEC418D38EC:2`;
    expect(findSuffixCount(body, suffix)).toBe(9659365);
  });
  it('treats padding entries (count 0) as not found', () => {
    expect(findSuffixCount(`${suffix}:0\n`, suffix)).toBe(0);
  });
  it('returns 0 when absent and ignores malformed lines', () => {
    expect(findSuffixCount('garbage\nABC:12\n', suffix)).toBe(0);
  });
  it('is case-insensitive', () => {
    expect(findSuffixCount(`${suffix.toLowerCase()}:3`, suffix)).toBe(3);
  });
});

describe('checkPasswordBreach', () => {
  it('sends ONLY the 5-character prefix, with padding, and no body or credentials', async () => {
    const fetchImpl = mockFetch(`${PASSWORD_SHA1.slice(5)}:42`);
    const result = await checkPasswordBreach('password', { fetchImpl });

    expect(result).toEqual({ found: true, count: 42 });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe(`${HIBP_RANGE_URL}5BAA6`);
    expect(init?.method).toBe('GET');
    expect(init?.body).toBeUndefined();
    expect(init?.credentials).toBe('omit');
    expect(init?.referrerPolicy).toBe('no-referrer');
    expect((init?.headers as Record<string, string>)['Add-Padding']).toBe('true');

    const serialized = JSON.stringify({ url, init });
    expect(serialized).not.toContain(PASSWORD_SHA1);
    expect(serialized).not.toContain(PASSWORD_SHA1.slice(5));
  });

  it('never transmits a distinctive plaintext password or its full/suffix hash', async () => {
    const canary = 'Lavender-Canary-7731!';
    const hash = createHash('sha1').update(canary).digest('hex').toUpperCase();
    const fetchImpl = mockFetch('');
    await checkPasswordBreach(canary, { fetchImpl });
    const [url, init] = fetchImpl.mock.calls[0]!;
    const serialized = JSON.stringify({ url, init });
    expect(url).toBe(`${HIBP_RANGE_URL}${hash.slice(0, 5)}`);
    expect(serialized).not.toContain(canary);
    expect(serialized).not.toContain(hash);
    expect(serialized).not.toContain(hash.slice(5));
    expect(serialized.toLowerCase()).not.toContain(hash.slice(5).toLowerCase());
  });

  it('reports not found when the suffix is absent', async () => {
    const fetchImpl = mockFetch('0018A45C4D1DEF81644B54AB7F969B88D65:1');
    expect(await checkPasswordBreach('a-very-unlikely-password-Zq81', { fetchImpl })).toEqual({
      found: false,
      count: 0,
    });
  });

  it('raises typed errors for HTTP failures, rate limits and network errors', async () => {
    await expect(checkPasswordBreach('x', { fetchImpl: mockFetch('', 503) })).rejects.toMatchObject({ kind: 'http' });
    await expect(checkPasswordBreach('x', { fetchImpl: mockFetch('', 429) })).rejects.toThrow(/Too many/);
    const failing = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    await expect(checkPasswordBreach('x', { fetchImpl: failing })).rejects.toBeInstanceOf(BreachCheckError);
  });

  it('times out', async () => {
    const hanging = vi.fn(
      (_u: string | URL | Request, init?: RequestInit) =>
        new Promise<Response>((_, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
        }),
    );
    await expect(checkPasswordBreach('x', { fetchImpl: hanging, timeoutMs: 20 })).rejects.toMatchObject({
      kind: 'timeout',
    });
  });

  it('refuses empty input without any request', async () => {
    const fetchImpl = mockFetch('');
    await expect(checkPasswordBreach('', { fetchImpl })).rejects.toBeInstanceOf(BreachCheckError);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
