# Images still needed

| Needed | Where it goes | Now |
|---|---|---|
| NOMS logo, SVG | `public/brand/noms-logo.svg` | Placeholder drawn in code (teal circle, cookie "O") |
| NOMS logo, PNG 512×512 | `public/brand/noms-logo.png` | Placeholder (rendered from the SVG) |
| Mascot waving with cookie | `src/assets/brand/mascot-wave.png` | Labelled placeholder |
| Mascot chef with tray | `src/assets/brand/mascot-chef.png` | Labelled placeholder |
| Mascot hugging big cookie | `src/assets/brand/mascot-hug.png` | Labelled placeholder |
| Mascot jumping | `src/assets/brand/mascot-jump.png` | Labelled placeholder |
| Mascot winking with heart cookie | `src/assets/brand/mascot-wink.png` | Labelled placeholder |
| ~~Product photos (10 soft cookies, 3 mini bottles)~~ | `src/assets/products/*.jpg` | Done 17 Dec 2026 (real photos, 800px square) |
| Box and set photos (2 pcs, 4 pcs, Combo, Bottle set) | `src/assets/products/`, then update paths in `src/pages/menu.astro` and `CartDrawer.astro` | SVGs |
| Seasonal box photos (CNY, Valentine's) | `src/assets/products/`, update `seasonal.json` | SVGs |
| Team / founder / outlet photos (About + homepage story) | replace `src/assets/placeholders/person-*.svg` usages | Generic SVG figures |
| Event / pop-up photos | update `image` in `events.json` | Cookie SVGs |
| Instagram grid (6 tiles) | `src/pages/index.astro` (`igTiles`) | Cookie SVGs |
| Partner logos (optional, with permission) | `events.json` → `partner.logo` | Initials badge |

Mascot PNGs should keep their white sticker outline and a transparent background; ~1000px square is plenty.
Logo/mascot placeholders are only created when the file is missing, so dropping in the real files is all that's needed.
Open Graph images (`/og/*.png`) are generated at build from the logo and mascot, so they update automatically.
