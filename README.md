# NOMS website

Static site for **NOMS** ("One Bite Just Isn't Enough"), a cookie brand with 4 outlets in Kota Kinabalu, Sabah.
Built with [Astro](https://astro.build) (static output), plain CSS and a little vanilla TypeScript.
Orders are **pickup only, sent via WhatsApp** — no payments, no database, no accounts, no API keys, no third-party scripts.

## Run it

Needs Node.js 22.23 or newer.

```bash
npm install
npm run dev          # http://localhost:4321 with live reload
npm run build        # builds to dist/
npm run serve        # serves dist/ with the real security headers (CSP), like Cloudflare Pages
npm test             # unit tests (Vitest)
npm run test:e2e     # browser smoke tests (Playwright) — run `npm run build` first
```

Playwright uses your installed Google Chrome (`channel: 'chrome'` in `playwright.config.ts`). Without Chrome, run `npx playwright install chromium` and remove that line.

## Edit content (no code needed)

Everything lives in `src/data/`. Edit the JSON, save, rebuild.

| File | What's in it |
|---|---|
| `site.json` | Site URL, **WhatsApp number**, social links, GrabFood/Foodpanda URLs, announcement bar text |
| `products.json` | Every flavour and mini bottle: name, description, tags (`new`, `bestseller`, `limited`), `available` (false = "Sold out"), card colour, image |
| `pricing.json` | All prices, in **sen** (RM30 = `3000`). Box sizes, specialty surcharge, combo and bottle set |
| `outlets.json` | Outlet addresses, map links, weekly hours (24h, several ranges per day allowed, `[]` = closed), special holiday hours |
| `events.json` | Pop-ups, bazaars and collabs. They sort themselves into Happening now / Upcoming / Past |
| `seasonal.json` | Seasonal drops (dates, products with prices) and the gifting grid |
| `faq.json`, `reviews.json` | FAQ questions and customer reviews |

Common changes:

- **WhatsApp number:** `site.json` → `whatsappNumber`, digits only with country code, e.g. `60123456789`.
- **Turn on delivery buttons:** paste the store links into `site.json` → `delivery.grabfood` / `delivery.foodpanda`. Empty = "Coming soon".
- **Add a 6- or 12-cookie box:** add `{ "size": 6, "priceSen": 4400, "name": "Box of 6" }` to `pricing.json` → `boxes`. The builder, menu and prices pick it up.
- **Mark a flavour sold out:** `"available": false` in `products.json`.
- **Change the announcement bar:** `site.json` → `announcement`. Change its `id` too so people who dismissed the old one see the new one.
- **Holiday hours:** `outlets.json` → `specialHours`, e.g. `"2027-02-06": []` (closed) or `"2026-12-25": [["12:00", "20:00"]]`.

All times and dates use Kota Kinabalu time (Asia/Kuching), whatever the visitor's own time zone.

## Swap in real images

- **Logo:** replace `public/brand/noms-logo.svg` and `public/brand/noms-logo.png` (512×512) with the real files. Same names.
- **Mascot:** replace the five files in `src/assets/brand/` (`mascot-wave.png`, `mascot-chef.png`, `mascot-hug.png`, `mascot-jump.png`, `mascot-wink.png`) with the real PNGs, same names. They're converted to AVIF/WebP automatically at build.
- **Product photos:** put photos in `src/assets/products/` (e.g. `matcha.jpg`, square-ish, at least 1000px) and change that product's `"image"` in `products.json` to `"products/matcha.jpg"`. Same for events and seasonal drops.
- **People:** the About page and homepage story use `src/assets/placeholders/person-*.svg`. Replace with photos the same way.

`npm run placeholders` regenerates the placeholder art. It never overwrites a logo or mascot file that already exists.

## Deploy to Cloudflare Pages (from GitHub)

1. Put this folder in a GitHub repository (`git init`, commit, push).
2. In the Cloudflare dashboard: **Workers & Pages → Create → Pages → Connect to Git**, pick the repo.
3. Build settings: Framework preset **Astro** (or None), build command `npm run build`, output directory `dist`.
4. Environment variable: `NODE_VERSION` = `22` (or newer).
5. Deploy. Every push to the main branch redeploys; other branches get preview URLs.
6. Add your domain under **Custom domains**, then set the same URL in `src/data/site.json` → `url` (used for canonical links, the sitemap and Open Graph images) and push.

Security headers (CSP, HSTS and others) and cache rules are in `public/_headers`; Cloudflare applies them automatically.

Rebuild at least once a month (or set a Cloudflare deploy hook on a schedule) so build-time defaults for events and seasonal drops stay fresh. The browser corrects them on load either way.

## How it's put together

```
public/            brand files, fonts, _headers, noscript.css
src/assets/        mascot PNGs (brand/) and placeholder SVGs (placeholders/)
src/components/    Header, MenuDrawer, CartDrawer, SearchOverlay, ProductCard, Carousel, Reviews, ...
src/data/          all content (JSON)
src/layouts/       Base.astro (head, SEO, header, drawers, footer)
src/lib/           pricing.ts, cart.ts, hours.ts, dates.ts, whatsapp.ts, schedule.ts (pure logic, unit tested)
src/pages/         one file per route; og/[key].png.ts makes Open Graph images at build
src/scripts/       browser code: drawers, cart drawer, search, carousels, box builder
tests/             unit/ (Vitest) and e2e/ (Playwright)
scripts/           placeholder generator and the local static server
```

See `DECISIONS.md` for judgement calls, `TODO-CONTENT.md` and `TODO-ASSETS.md` for what the client still needs to supply.
