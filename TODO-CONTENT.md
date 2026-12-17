# Content still needed from NOMS

Everything below is placeholder and should be replaced before launch.

## Must have
- [ ] **WhatsApp number** — `src/data/site.json` → `whatsappNumber` (currently `60XXXXXXXXXX`; order buttons will not work until this is set).
- [ ] **Site URL / domain** — `site.json` → `url` (currently `https://www.noms.example`).
- [ ] **Outlet addresses** for City Mall, Karamunsing, Riverson, ITCC — `src/data/outlets.json` (all marked `"placeholder": true`; remove that flag once real).
- [ ] **Opening hours** per outlet (currently 10am–10pm daily for all) and **holiday hours** (`specialHours` has example entries for 25 Dec 2026 and 6 Feb 2027).
- [ ] **Google Maps links** per outlet (currently searches) and **map coordinates** (`geo`, used in search-engine data and the schematic map).
- [ ] **Single mini bottle price** — not confirmed, so bottles are only sold as a 2-bottle set (RM24) or in a Combo. If a single price exists, set `pricing.json` → `singleBottleSen` and tell the developer (`src/lib/pricing.ts`, `singlePriceSen`).
- [ ] **Social links** — Instagram, TikTok, Facebook URLs and handle in `site.json` (currently guesses: `noms.kk`).
- [ ] **"Halal-friendly ingredients" badge** on the homepage — confirm the wording is accurate. Do not claim certification unless NOMS is certified (`src/pages/index.astro`, badges).

## Copy
- [ ] Flavour descriptions (all 13) — `products.json` (written as placeholder copy).
- [ ] Which flavours are `new`, `bestseller`, `limited`, and which are sold out (Mili Dinosaur is set to sold out to demo the state).
- [ ] Brand story — `src/pages/about.astro` and the homepage story section.
- [ ] Customer reviews — `src/data/reviews.json` (3 clearly marked placeholders; use real reviews with permission).
- [ ] FAQ answers — `src/data/faq.json`, especially freshness/shelf life, order lead times and payment.
- [ ] Terms and Privacy pages — `src/pages/terms.astro`, `src/pages/privacy.astro` (placeholder; have them reviewed, Malaysia PDPA).
- [ ] Allergen statement (placeholder in Terms).

## Events & seasonal
- [ ] Real pop-ups/collabs — `src/data/events.json`. The two "PLACEHOLDER" entries (Christmas market, CNY collab) should be replaced or deleted. Confirm the Maxis pop-up and Sunset Bazaar details (26–28 June 2026).
- [ ] Partner logos — only with the partner's permission (`partner.logo` in `events.json`).
- [ ] Seasonal drops — `src/data/seasonal.json`: CNY 2027 box (RM52, RM28 duo) and Valentine's box (RM38) prices, dates and contents are placeholders.

## Delivery
- [ ] GrabFood store link — `site.json` → `delivery.grabfood`.
- [ ] Foodpanda store link — `site.json` → `delivery.foodpanda`.
