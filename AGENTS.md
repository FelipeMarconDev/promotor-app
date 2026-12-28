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

- `index.html`: single-screen shell with a top highlighted-product card (25–30dvh), middle product list, right category sidebar, slide-up variants strip, and bottom bar (Cadastrar, collapse, Validades, Marcados), all equal width/appearance. Menu is accessed from inside the Cadastrar popup; scan/expiry/edit use native `<dialog>` elements. No router.
- `app.js`: one IIFE, no modules. Owns localStorage state/rendering, install prompt, BarcodeDetector scan loop, and SW registration. Renders valid EAN-13 codes as inline SVG barcodes with no dependencies; other codes fall back to plain text.
- `styles.css`: mobile-only, 480px max shell, safe-area insets. Right-handed layout is the default; `:root[data-hand="left"]` mirrors the sidebar and bottom bar for left-handed users.
- `sw.js`: precaches `APP_SHELL`; network-first navigations, stale-while-revalidate for other same-origin GETs.
- `manifest.webmanifest` + `icons/`: install assets. `icons/*.svg` are sources for the PNGs; keep 192px, 512px, and maskable 512px exports.
- All asset paths are relative (`./`) so the app also works from a subdirectory.

## Data

- Products persist only in `localStorage` under `promoter.products.v1`; there is no backend or sync.
- Shape: `{ barcode, name, tags, quantity, createdAt, updatedAt, expiresAt, marked }`; quantity is clamped to 0–999 and kept only for legacy compatibility (no quantity UI), expiresAt is `YYYY-MM-DD` or empty, marked is boolean (missing loads as `false`). Tags are lowercase strings parsed from a comma-separated field (accents kept). The register form creates products with quantity 0.
- User-defined categories persist in `promoter.categories.v1` (array of lowercase tags). Missing categories merge in tags found on existing products. Categories can be added/removed in the Cadastrar dialog; removing a category also strips it from products. Product form tags auto-add missing categories.
- Variants are inferred from the product name: a trailing weight/volume token (`SIZE_PATTERN` in `app.js`), then a trailing known container phrase from `CONTAINER_VARIANTS` (`Long Neck`, `Lata`, `Garrafa` etc., longest match first). The remaining text is the base name used to group list rows; no explicit variant field.
- The list renders one row per base-name group. Selecting a row opens the highlight card for a variant; the variants strip is a 3-per-row grid (wrap-reverse + rtl, so items fill bottom-to-top, right-to-left) showing uppercase container and larger size. Clicking an unselected variant selects it; clicking the already-active variant toggles `product.marked`. Marked variants stay highlighted whether active or not: `.variant-button.is-marked` gets a yellow border and yellow-tinted background; `.variant-button.is-active.is-marked` gets the blue-yellowish active background and extra outline. The `.product-mark` bookmark is shown only on list rows (base-name group if any variant is marked, flat rows if that product is marked), not on variant tiles. In the flat listing modes (Marcado or Validade toggles), rows are ungrouped, show each product's full name, and the variants strip and drag handles are hidden.
- Bottom bar has four equal-width buttons: Cadastrar, triangle collapse, Validades toggle, Marcados toggle. Menu lives inside the Cadastrar dialog (the menu panel is nested in that `<dialog>` so it stays above the modal). Validades filters products with any `expiresAt` and sorts by soonest date ascending (array order = bottom-to-top). The Validades and Marcados buttons show `.bar-badge` item counts based on the current filters (hidden at 0): yellow for Marcados (`.bar-badge-marked`) and white on red with a dark border for Validades (`.bar-badge-expiry`, theme CSS vars). The Validades badge counts only expired items or items expiring within 30 days (`getExpiryStatus(...) !== "info"`), while its list still shows all products with an expiry date.
- `promoter.theme.v1` stores `dark`/`light`; `promoter.hand.v1` stores `right`/`left`.
- CSV import/export lives in the Menu inside the Cadastrar dialog (`product,barcode` header). Import adds only unknown barcodes with quantity 0; export downloads a UTF-8 CSV. Tags and marked state are deliberately not part of the CSV.
- List is bottom-anchored and rendered bottom-to-top (CSS `column-reverse`); order is the persisted `products` array order (no recency sorting). Dragging a row by its `.product-drag` handle reorders whole base-name groups in `products` and saves; expiry/edit changes never reorder. New/imported products are unshifted to the bottom.
- Selecting an item opens the top card (name, expiry date when set, barcode, and Deletar/Editar/Validade actions; no mark button) and scrolls the selected row into view within the list viewport so it stays visible when the top card and variant strip open; the centered triangle button collapses the card. Variant strip appears between list and bottom bar when the selected product has siblings in the same base-name group or a parsed variant descriptor, except in flat listing modes.
- The Marcados toggle filters to marked items; a 550 ms hold or double tap on it unmarks all marked products and turns off the marked filter. The Validades toggle filters to products with an expiry date and sorts by closest expiry. The two listing modes are mutually exclusive: clicking the active toggle returns to the default list, and activating one turns off the other (`markedOnly` vs `expiryListOnly`).
- Filters: category sidebar buttons are ordered by descending product count and show unique uppercase prefixes (extended to the next letters when a prefix repeats), with the full category in `title`/`aria-label`; selections combine with OR. Expiry dots in Menu combine with OR; both combine with the active listing mode (Marcados or Validades) using AND. There is no text search or list-count indicator besides the two bottom-bar counts; list rows show name/tags, plus the expiry pill only in Validades mode (barcode numbers appear only on the top card and variant strip). Selection/filters are session state, not persisted.
- Changing the key or shape requires a migration or an explicit reset.

## PWA gotchas

- Bump `CACHE_NAME` in `sw.js` when changing `APP_SHELL` or cached file layout, otherwise returning users can keep stale assets.
- `BarcodeDetector` is unavailable in some browsers; manual barcode entry must keep working.
- Verify installability in Chrome DevTools under Application → Manifest / Service Workers.
