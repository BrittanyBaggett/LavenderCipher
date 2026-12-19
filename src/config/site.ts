/**
 * Site-wide configuration. Change values here, not throughout the code.
 *
 * MONETIZATION AND ANALYTICS ARE OFF BY DEFAULT. Even when enabled, ads,
 * affiliate widgets and analytics never load on pages marked `sensitive`
 * (every page that handles passwords). This is enforced in BaseLayout, in the
 * generated Content Security Policy, and by tests/build/security.test.ts.
 */

export const SITE = {
  name: 'LavenderCipher',
  tagline: 'Stronger passwords. Smarter security.',
  url: 'https://lavendercipher.com',
  description:
    'Free, private password tools: check password strength, generate secure and memorable passwords and passphrases, and check for breaches. Everything runs in your browser.',
  locale: 'en_US',
  language: 'en',
  contactEmail: { user: 'hello', domain: 'lavendercipher.com' },
  operator: {
    /** Shown in legal pages. Replace before launch. */
    name: 'LavenderCipher',
    type: 'individual',
    country: 'United States',
    /** Used in the Terms of Use governing-law clause. */
    governingLaw: 'the State of Washington',
  },
  legalLastUpdated: '2026-12-01',
  /** Bump when the Privacy Policy's substance changes (e.g. analytics or ads switched on). */
  privacyLastUpdated: '2026-12-18',
  /** Bump when Security & Methodology changes. */
  methodologyLastUpdated: '2026-12-18',
  /**
   * Search-engine ownership verification meta tags, added to the homepage only.
   * Keep them after verification succeeds, or the site becomes unverified.
   */
  siteVerification: {
    bing: 'E370A41F15E410D83991A91625FA6BD8', // <meta name="msvalidate.01">
    google: '', // <meta name="google-site-verification">, if you ever use the meta-tag method
    /** AdSense ownership check. A meta tag only: loads no ad script. */
    adsense: 'ca-pub-4574249324540106', // <meta name="google-adsense-account">
    /** Impact.com affiliate network. Impact's checker reads a `value` attribute, not `content`. */
    impact: 'd67ce82d-f6dd-4db2-9a61-83f9763ee1c3', // <meta name="impact-site-verification">
  },
  /** CC BY 3.0 US attribution for the EFF wordlist (required by its license). */
  wordlistAttribution: {
    text: 'Passphrase words from the EFF Large Wordlist by the Electronic Frontier Foundation, licensed under CC BY 3.0 US.',
    url: 'https://www.eff.org/dice',
    licenseUrl: 'https://creativecommons.org/licenses/by/3.0/us/',
  },
} as const;

export const MONETIZATION = {
  ads: {
    /** Google AdSense. Only ever rendered on non-sensitive (educational) pages. */
    /** Stays false until AdSense approves the site and slot IDs are added below. */
    enabled: false,
    adsenseClientId: 'ca-pub-4574249324540106',
    /** Ad slot IDs by placement name, from your AdSense account. */
    slots: {
      'article-inline': '',
      'article-end': '',
    } as Record<string, string>,
  },
  affiliates: {
    enabled: false,
    /**
     * Password manager or security-product partners. Rendered with
     * rel="sponsored" and a disclosure, only on non-sensitive pages.
     */
    partners: [] as Array<{
      name: string;
      url: string;
      blurb: string;
      highlights?: string[];
    }>,
  },
} as const;

export const ANALYTICS = {
  /**
   * Optional privacy-friendly, cookieless analytics (Cloudflare Web Analytics).
   * Never loaded on sensitive pages. Do NOT turn on Cloudflare's "automatic
   * setup" injection, because that would inject the beacon into every page,
   * including tool pages. The CSP would block it there anyway.
   */
  /** Standalone Web Analytics site for lavendercipher.com (JS snippet install, not Pages-managed). */
  cloudflareBeaconToken: 'eecc1106bc35410cb6f70f27984a95e3',
} as const;

export interface NavItem {
  label: string;
  href: string;
  description?: string;
}

export const TOOLS: NavItem[] = [
  {
    label: 'Password Strength Checker',
    href: '/password-strength-checker/',
    description: 'See how strong your password really is, what makes it weak, and how long it could take to crack.',
  },
  {
    label: 'Random Password Generator',
    href: '/random-password-generator/',
    description: 'Create truly random passwords from 8 to 128 characters with the character types you choose.',
  },
  {
    label: 'Memorable Password Generator',
    href: '/memorable-password-generator/',
    description: 'Get five strong passwords built from random words, which are easier to remember.',
  },
  {
    label: 'Passphrase Generator',
    href: '/passphrase-generator/',
    description: 'Generate long, easy-to-type passphrases from a 7,776-word list, with entropy shown.',
  },
  {
    label: 'Password Breach Checker',
    href: '/password-breach-checker/',
    description: 'Check whether a password has appeared in known data breaches without ever sending it.',
  },
];

export const NAV: NavItem[] = [
  { label: 'Strength Checker', href: '/password-strength-checker/' },
  { label: 'Generators', href: '/random-password-generator/' },
  { label: 'Breach Checker', href: '/password-breach-checker/' },
  { label: 'Learn', href: '/learn/' },
];

export const FOOTER_LINKS: Record<string, NavItem[]> = {
  Tools: TOOLS.map(({ label, href }) => ({ label, href })),
  Learn: [
    { label: 'Learning Center', href: '/learn/' },
    { label: 'How to create a strong password', href: '/learn/how-to-create-a-strong-password/' },
    { label: 'Password entropy explained', href: '/learn/password-entropy-explained/' },
    { label: 'How password cracking works', href: '/learn/how-password-cracking-works/' },
  ],
  LavenderCipher: [
    { label: 'About', href: '/about/' },
    { label: 'Security & Methodology', href: '/security/' },
    { label: 'Contact', href: '/contact/' },
  ],
  Legal: [
    { label: 'Privacy Policy', href: '/privacy/' },
    { label: 'Terms of Use', href: '/terms/' },
    { label: 'Affiliate Disclosure', href: '/affiliate-disclosure/' },
  ],
};
