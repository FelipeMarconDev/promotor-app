# AGENTS.md

## Project

- `APP Promotor` is a mobile-only PWA for registering product barcodes and tracking quantities to bring from the warehouse.
- Vanilla HTML/CSS/JS: no build step, dependencies, tests, or lint config. Keep it that way unless the user confirms a toolchain.
- UI copy is pt-BR; variables and other code identifiers are English.

## Commands

- Run locally: `python3 -m http.server 8080`, then open `http://localhost:8080`.
- Syntax-check JS: `node --check app.js && node --check sw.js`.
- Service worker and camera (`getUserMedia`) require `localhost` or HTTPS. Opening `index.html` via `file://` breaks both.

## Structure

- `index.html`: two pre-rendered views (`register` / `list`), a native `<dialog>` scanner, and a toast. Navigation is JS show/hide, not a router.
- `app.js`: one IIFE, no modules. Owns localStorage state/rendering, install prompt, BarcodeDetector scan loop, and SW registration. Renders valid EAN-13 codes as inline SVG barcodes with no dependencies; other codes fall back to plain text.
- `styles.css`: mobile-only, 480px max shell, safe-area insets. No desktop layout is needed.
- `sw.js`: precaches `APP_SHELL`; network-first navigations, stale-while-revalidate for other same-origin GETs.
- `manifest.webmanifest` + `icons/`: install assets. `icons/*.svg` are sources for the PNGs; keep 192px, 512px, and maskable 512px exports.
- All asset paths are relative (`./`) so the app also works from a subdirectory.

## Data

- Products persist only in `localStorage` under `promoter.products.v1`; there is no backend or sync.
- Shape: `{ barcode, name, quantity, createdAt, updatedAt }`; quantity is clamped to 0–999. The register form creates products with quantity 0; quantity is adjusted only from the list.
- CSV import/export lives in the list view (`product,barcode` header). Import adds only unknown barcodes with quantity 0; export downloads a UTF-8 CSV.
- The list renders sorted by quantity descending, then by `updatedAt` descending for ties (most recently changed first). Quantity changes keep the current visual order for 1.5 s after the last click, then re-sort.
- Changing the key or shape requires a migration or an explicit reset.

## PWA gotchas

- Bump `CACHE_NAME` in `sw.js` when changing `APP_SHELL` or cached file layout, otherwise returning users can keep stale assets.
- `BarcodeDetector` is unavailable in some browsers; manual barcode entry must keep working.
- Verify installability in Chrome DevTools under Application → Manifest / Service Workers.
