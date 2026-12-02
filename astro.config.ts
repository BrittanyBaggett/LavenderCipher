import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import securityHeaders from './integrations/security-headers.mjs';
import { ANALYTICS, MONETIZATION, SITE } from './src/config/site';

export default defineConfig({
  site: SITE.url,
  trailingSlash: 'always',
  build: {
    format: 'directory',
    // No inline <style>: the CSP is style-src 'self'.
    inlineStylesheets: 'never',
  },
  vite: {
    build: {
      // No inline scripts or data: URIs for JS/CSS: the CSP is script-src 'self'.
      assetsInlineLimit: 0,
    },
  },
  devToolbar: { enabled: false },
  prefetch: false,
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/404'),
    }),
    securityHeaders({
      ads: MONETIZATION.ads.enabled && Boolean(MONETIZATION.ads.adsenseClientId),
      analytics: Boolean(ANALYTICS.cloudflareBeaconToken),
    }),
  ],
});
