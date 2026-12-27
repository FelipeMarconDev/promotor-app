# AGENTS.md

## Project

- `Promotor APP` is a mobile-only PWA for registering product barcodes and tracking quantities to bring from the warehouse.
- Vanilla HTML/CSS/JS: no build step, dependencies, tests, or lint config. Keep it that way unless the user confirms a toolchain.
- UI copy is pt-BR; variables and other code identifiers are English.

## Commands

- Run locally: `python3 -m http.server 8080`, then open `http://localhost:8080`.
- Syntax-check JS: `node --check app.js && node --check sw.js`.
- Service worker and camera (`getUserMedia`) require `localhost` or HTTPS. Opening `index.html` via `file://` breaks both.

## Structure

- `index.html`: single-screen shell with a top highlighted-product card (25–30dvh), middle product list, right category sidebar, slide-up variants strip, and bottom bar (Menu, Cadastrar, arrow-down, Marcado). Menu and Cadastrar are popups; scan/expiry/edit use native `<dialog>` elements. No router.
- `app.js`: one IIFE, no modules. Owns localStorage state/rendering, install prompt, BarcodeDetector scan loop, and SW registration. Renders valid EAN-13 codes as inline SVG barcodes with no dependencies; other codes fall back to plain text.
- `styles.css`: mobile-only, 480px max shell, safe-area insets. Right-handed layout is the default; `:root[data-hand="left"]` mirrors the sidebar and bottom bar for left-handed users.
- `sw.js`: precaches `APP_SHELL`; network-first navigations, stale-while-revalidate for other same-origin GETs.
- `manifest.webmanifest` + `icons/`: install assets. `icons/*.svg` are sources for the PNGs; keep 192px, 512px, and maskable 512px exports.
- All asset paths are relative (`./`) so the app also works from a subdirectory.

## Data

- Products persist only in `localStorage` under `promoter.products.v1`; there is no backend or sync.
- Shape: `{ barcode, name, tags, quantity, createdAt, updatedAt, expiresAt, marked }`; quantity is clamped to 0–999 and kept only for legacy compatibility (no quantity UI), expiresAt is `YYYY-MM-DD` or empty, marked is boolean (missing loads as `false`). Tags are lowercase strings parsed from a comma-separated field (accents kept). The register form creates products with quantity 0.
- User-defined categories persist in `promoter.categories.v1` (array of lowercase tags). Missing categories merge in tags found on existing products. Categories can be added/removed in the Cadastrar dialog; removing a category also strips it from products. Product form tags auto-add missing categories.
- Variants are inferred by equal normalized product name (different barcodes); no explicit variant field.
- `promoter.theme.v1` stores `dark`/`light`; `promoter.hand.v1` stores `right`/`left`.
- CSV import/export lives in the Menu popup (`product,barcode` header). Import adds only unknown barcodes with quantity 0; export downloads a UTF-8 CSV. Tags and marked state are deliberately not part of the CSV.
- List is bottom-anchored and rendered bottom-to-top (CSS `column-reverse`); sorted by `updatedAt` descending. Expiry/edit changes keep current visual order for 1.5 s after the last action, then re-sort.
- Selecting an item opens the top card (name, expiry date when set, barcode, actions); arrow-down collapses it. Variant strip appears between list and bottom bar only when the selected product has same-name siblings.
- The Marcado toggle filters to marked items; a 550 ms hold or double tap on it unmarks all marked products and turns off the marked filter.
- Filters: category sidebar buttons are ordered by descending product count and show unique uppercase prefixes (extended to the next letters when a prefix repeats), with the full category in `title`/`aria-label`; selections combine with OR. Expiry dots in Menu combine with OR; both combine with the Marcado toggle (`markedOnly`). There is no text search or list-count indicator; list items show name/tags/expiry only (barcode numbers appear only on the top card and variant strip). Selection/filters are session state, not persisted.
- Changing the key or shape requires a migration or an explicit reset.

## PWA gotchas

- Bump `CACHE_NAME` in `sw.js` when changing `APP_SHELL` or cached file layout, otherwise returning users can keep stale assets.
- `BarcodeDetector` is unavailable in some browsers; manual barcode entry must keep working.
- Verify installability in Chrome DevTools under Application → Manifest / Service Workers.
