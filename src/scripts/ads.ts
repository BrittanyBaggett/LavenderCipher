/**
 * Initializes AdSense units on the page. Only bundled into pages where
 * components/AdSlot.astro renders an ad, which is never a password tool page.
 * Kept in an external file because the CSP forbids inline scripts.
 */
declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

if (document.body.dataset.sensitive !== 'true') {
  document.querySelectorAll('ins.adsbygoogle:not([data-adsbygoogle-status])').forEach(() => {
    (window.adsbygoogle = window.adsbygoogle || []).push({});
  });
}

export {};
