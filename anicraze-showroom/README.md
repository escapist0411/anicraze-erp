# ANICRAZE public showroom — approved homepage + complete catalogue

A separate, local-only React/TypeScript/Vite website. This directory does not use the ERP, its PHP API, its credentials, or its database. The existing `frontend/`, `hostinger-api/`, and `public-website/` projects are independent.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:4174. Build with `npm run build`; preview the static build with `npm run preview`.

## Review scope

The approved homepage contains a session-aware 2.75-second intro, responsive navigation, a ten-object scroll showroom, collection previews, a horizontal featured edit, a brand statement, shop previews, an enquiry CTA, and the footer. The independently lazy-loaded `/products` now contains the complete supplied-photo catalogue, searchable by name, franchise and category, with filters, previews, 24-card progressive batches, and `/products/:slug` detail pages. Other supporting routes remain the approved first-milestone design.

Ten curated products appear ONLY in the homepage cinematic sequence. All 64 supplied JPEGs are represented by 55 unique catalogue presentations; nine byte-identical repeats are explicitly mapped rather than published twice. No distinct poses/colourways were merged. Three uncertain identities use generic labels and remain included. `src/data/catalogue.json` is the central public presentation manifest; `src/data/products.json` remains the separate ten-hero edit. Prices, stock, specifications and availability are not inferred from source-photo labels. See `docs/product-asset-audit.md` for current counts, limitations and validation.

## Rebuilding supplied-photo derivatives

Originals are never edited. The optional local Apple Vision extractor requires macOS with Vision foreground-mask support; derivative building/checking requires Python with Pillow. Commands take explicit local directories:

```sh
xcrun swift scripts/extract-catalogue.swift ../Anicraze_products docs/asset-inventory.json /tmp/anicraze-catalogue-masks
python scripts/build-catalogue.py ../Anicraze_products /tmp/anicraze-catalogue-masks
python scripts/check-catalogue.py ../Anicraze_products
```

Source-specific annotations live in `scripts/catalogue-annotations.json`. Final reviewed decisions use 43 cutouts and 12 retained photos, superseding initial presentation preferences in the annotations. The legacy `prepare-assets.py` / `extract-cutouts.swift` are not the full-catalogue pipeline. Export filenames are content-addressed, responsive descriptors use actual pixel widths, and no derivative is enlarged beyond native resolution. Gallery arrays support future verified alternate views without inventing them today.

## Enquiry behaviour

There is no fake form backend. The validated form prepares a message locally, then provides an explicit WhatsApp link to the official public number documented in the existing project (+91 80105 26600). The visitor reviews and sends it in WhatsApp. No message is automatically sent, and the form does not store personal details. A future server submission should be a separate public enquiry endpoint with validation, consent, anti-abuse controls, defined retention, delivery acknowledgement, and explicit error states. It must never connect a public form directly to ERP internals.

## Verification and deployment boundary

`npm run qa` uses Playwright and local Google Chrome; its default QA port is 4175. For the standard preview, use `QA_URL=http://127.0.0.1:4174 npm run qa`. QA screenshots/results stay in ignored `qa-output/`. The test never submits a WhatsApp message. `scripts/qa.mjs` / `qa:milestone` retain historical first-milestone tests with obsolete ten-card catalogue assumptions; use the current catalogue suite. `docs/performance-report.json` records file/gzip sizes; `docs/product-asset-audit.md` records current route payloads and validation. Physical-device WebGL testing is still needed.

Apache SPA fallback is prepared in `public/.htaccess`; Vite handles local route refreshes. Do not upload this build over the current website without a separately approved deployment. Canonical/OG URLs and the sitemap reserve `https://anicraze.com`; no hosting or DNS action has been taken. Before public launch, add route prerendering/server-rendered metadata for social crawlers and proper server-side 404 status handling.

The project uses GSAP, React Three Fiber/Three.js, and a self-hosted Geist font with its included license. The ANICRAZE brand and supplied product photographs remain the owner's assets. This project grants no open-source rights to the client assets or software.
