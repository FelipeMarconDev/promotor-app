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

- `index.html`: single-screen shell with a top highlighted-product card (25–30dvh), middle product list, right category sidebar, slide-up variants strip, and bottom bar (Menu, collapse, Validades, Marcados), all equal width/appearance. Menu opens a non-modal overlay with brand/link header, app options, and Cadastrar Produto while keeping the bottom bar visible; scan/expiry/edit use native `<dialog>` elements. No router.
- `app.js`: one IIFE, no modules. Owns localStorage state/rendering, install prompt, BarcodeDetector scan loop, and SW registration. Renders valid EAN-13 codes as inline SVG barcodes with no dependencies; other codes fall back to plain text.
- `styles.css`: mobile-only, 480px max shell, safe-area insets. Right-handed layout is the default; `:root[data-hand="left"]` mirrors the sidebar and bottom bar for left-handed users.
- `sw.js`: precaches `APP_SHELL`; network-first navigations, stale-while-revalidate for other same-origin GETs.
- `manifest.webmanifest` + `icons/`: install assets. `icons/*.svg` are sources for the PNGs; keep 192px, 512px, and maskable 512px exports.
- All asset paths are relative (`./`) so the app also works from a subdirectory.

## Data

- Products persist only in `localStorage` under `promoter.products.v1`; there is no backend or sync.
- Shape: `{ barcode, name, tags, quantity, createdAt, updatedAt, expiresAt, marked }`; quantity is clamped to 0–999 and kept only for legacy compatibility (no quantity UI), expiresAt is `YYYY-MM-DD` or empty, marked is boolean (missing loads as `false`). Tags hold one product category, stored with every word capitalized (first letter uppercase per word, accents kept). Products without a category default to `Não Definido`, including imported ones; legacy `ND` normalizes to `Não Definido`, adding/editing a category replaces it, and clearing the edit category returns to `Não Definido`. The register/edit forms enforce a single category and create products with quantity 0.
- Categories are rebuilt from product tags and persisted in `promoter.categories.v1`. The sidebar derives visible categories from the products themselves, and there is no separate category manager or expiry-dot filter in the Menu.
- Variants are inferred from the product name: a trailing weight/volume token (`SIZE_PATTERN` in `app.js`), then a trailing known container phrase from `CONTAINER_VARIANTS` (`Long Neck`, `Lata`, `Garrafa` etc., longest match first). The remaining text is the base name used to group list rows; no explicit variant field.
- The list renders one row per base-name group. Selecting a row opens the highlight card for a variant; the card shows the product name, expiry (when set), the category pill after the expiry, barcode, and actions. When the selected product is marked, the card eyebrow changes from "Selecionado" to "Marcado" in yellow (`.highlight-card.is-marked .eyebrow`). The variants strip is a 3-per-row grid (wrap-reverse + rtl, so items fill bottom-to-top, right-to-left) showing uppercase container and larger size. Clicking an unselected variant selects it; clicking the already-active variant toggles `product.marked`. Marked variants stay highlighted whether active or not: `.variant-button.is-marked` gets a yellow border and yellow-tinted background; `.variant-button.is-active.is-marked` gets the blue-yellowish active background and extra outline. The `.product-mark` bookmark is shown only on list rows (base-name group if any variant is marked, flat rows if that product is marked), not on variant tiles. In the flat listing modes (Marcado or Validade toggles), rows are ungrouped, show each product's full name, and the variants strip and drag handles are hidden.
- Bottom bar has four equal-width buttons: Menu, triangle collapse, Validades toggle, Marcados toggle. Menu opens a non-modal overlay above the content but below the bottom bar, so the bottom bar stays visible and clickable; clicking any bottom bar button closes the Menu (and the button's own action still runs). The top section keeps its own background and shows the Promotor APP brand/icon and the Promotor-App.FelipeMarcon.dev link; the middle section holds Modo canhoto, theme, install, CSV import/export and Limpar lista; the bottom section holds Cadastrar Produto (barcode + scan, name, single category with each word capitalized, Adicionar à lista). Horizontal borders separate the three sections. Validades filters products with any `expiresAt` and sorts by soonest date ascending (array order = bottom-to-top). The Validades and Marcados buttons show `.bar-badge` item counts based on the current filters (hidden at 0): yellow for Marcados (`.bar-badge-marked`) and white on red with a dark border for Validades (`.bar-badge-expiry`, theme CSS vars). The Validades badge counts only expired items or items expiring within 30 days (`getExpiryStatus(...) !== "info"`), while its list still shows all products with an expiry date.
- `promoter.theme.v1` stores `dark`/`light`; `promoter.hand.v1` stores `right`/`left`.
- CSV import/export lives in the Menu middle section (`Product,Barcode,Category` header; import also accepts old `product,barcode` files). Import reads the third column as category (normalized word capitalization, default `Não Definido` when the column is missing or empty), adds only unknown barcodes with quantity 0; export downloads a UTF-8 CSV including each product's category. Marked state is deliberately not part of the CSV.
- List is bottom-anchored and rendered bottom-to-top (CSS `column-reverse`); order is the persisted `products` array order (no recency sorting). Dragging a row by its `.product-drag` handle reorders whole base-name groups in `products` and saves; expiry/edit changes never reorder. New/imported products are unshifted to the bottom.
- Selecting an item opens the top card (name, expiry date when set, barcode, and Deletar/Editar/Validade actions; no mark button) and scrolls the selected row into view within the list viewport so it stays visible when the top card and variant strip open; the centered triangle button collapses the card. Variant strip appears between list and bottom bar when the selected product has siblings in the same base-name group or a parsed variant descriptor, except in flat listing modes.
- The Marcados toggle filters to marked items; a 550 ms hold or double tap on it unmarks all marked products and turns off the marked filter. The Validades toggle filters to products with an expiry date and sorts by closest expiry. The two listing modes are mutually exclusive: clicking the active toggle returns to the default list, and activating one turns off the other (`markedOnly` vs `expiryListOnly`).
- Filters: category sidebar buttons are circular bordered buttons ordered by descending product count and show unique two-letter uppercase labels, with the full category in `title`/`aria-label`. Single-word categories start with their first two letters; multi-word categories start with the initials of the first two words. On a collision, the category with more products keeps the default label while the others fall back to first+third letter (and onward) for one word or first+second letter of the first word for multi-word categories. Category selection is exclusive (one active at a time, clicking another switches, clicking the active one clears it) and combines with the active listing mode (Marcados or Validades) using AND. There is no expiry-dot filter, menu clear-filters action, text search, or list-count indicator besides the two bottom-bar counts; list rows show name and no category pill, plus the expiry pill only in Validades mode (barcode numbers appear only on the top card and variant strip). Selection/filters are session state, not persisted.
- Changing the key or shape requires a migration or an explicit reset.

## PWA gotchas

- Bump `CACHE_NAME` in `sw.js` when changing `APP_SHELL` or cached file layout, otherwise returning users can keep stale assets.
- `BarcodeDetector` is unavailable in some browsers; manual barcode entry must keep working.
- Verify installability in Chrome DevTools under Application → Manifest / Service Workers.
