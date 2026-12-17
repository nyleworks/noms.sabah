import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import site from './src/data/site.json' with { type: 'json' };
import products from './src/data/products.json' with { type: 'json' };

// Per-flavour card colours from products.json, bundled into the site CSS (inline style attributes are blocked by the CSP).
const flavourCss = {
  name: 'noms-flavour-css',
  resolveId: (id) => (id === 'virtual:flavours.css' ? '\0virtual:flavours.css' : null),
  load: (id) => (id === '\0virtual:flavours.css' ? products.map((p) => `[data-tint="${p.id}"]{--tint:${p.color}}`).join('\n') : null),
};

export default defineConfig({
  site: site.url,
  output: 'static',
  // Load the next page on hover/tap (all browsers); Chromium also prerenders via /speculationrules.json (see public/_headers).
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  trailingSlash: 'never',
  // about.html is served at /about by Cloudflare Pages, matching our canonical URLs.
  build: { format: 'file', inlineStylesheets: 'never' },
  // Never inline scripts/assets: the CSP allows only same-origin files (no 'unsafe-inline').
  vite: { build: { assetsInlineLimit: 0 }, plugins: [flavourCss] },
  devToolbar: { enabled: false },
  integrations: [sitemap({ filter: (page) => !page.includes('/404') })],
});
