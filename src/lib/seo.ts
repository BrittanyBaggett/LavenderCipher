/** Structured-data (JSON-LD) builders. */
import { SITE } from '../config/site';

const abs = (path: string) => new URL(path, SITE.url).href;
const stripTags = (html: string) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

export function faqJsonLd(items: { q: string; a: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((i) => ({
      '@type': 'Question',
      name: i.q,
      acceptedAnswer: { '@type': 'Answer', text: stripTags(i.a) },
    })),
  };
}

export function toolJsonLd(opts: { name: string; description: string; path: string; features?: string[] }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: opts.name,
    description: opts.description,
    url: abs(opts.path),
    applicationCategory: 'SecurityApplication',
    operatingSystem: 'Any (runs in your web browser)',
    browserRequirements: 'Requires JavaScript and the Web Crypto API',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    featureList: opts.features,
    publisher: { '@type': 'Organization', name: SITE.name, url: SITE.url },
  };
}

export function websiteJsonLd() {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE.name,
      url: SITE.url,
      description: SITE.description,
      inLanguage: SITE.language,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: SITE.name,
      url: SITE.url,
      logo: abs('/logo-512.png'),
      slogan: SITE.tagline,
      email: `${SITE.contactEmail.user}@${SITE.contactEmail.domain}`,
    },
  ];
}

export function articleJsonLd(opts: {
  title: string;
  description: string;
  path: string;
  published: Date;
  updated?: Date;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: opts.title,
    description: opts.description,
    url: abs(opts.path),
    mainEntityOfPage: abs(opts.path),
    datePublished: opts.published.toISOString(),
    dateModified: (opts.updated ?? opts.published).toISOString(),
    image: abs('/og-image.png'),
    author: { '@type': 'Organization', name: SITE.name, url: SITE.url },
    publisher: { '@type': 'Organization', name: SITE.name, logo: { '@type': 'ImageObject', url: abs('/logo-512.png') } },
    inLanguage: SITE.language,
  };
}
