# First milestone verification — 22 October 2026

Historical first-milestone evidence. Current catalogue scope, image counts and payloads are documented in `product-asset-audit.md`, superseding the ten-card scope below. Earlier unchanged-page checks are retained separately from the current catalogue suite.

## Completed checks

- TypeScript and Vite production build: PASS.
- Browser suite: 88 checks passed, zero failed. It exercises the homepage at 1440, 1280, 1024, 768, 430, 390, and 375 px; overflow; loaded images; direct route refresh; products/search/filter/quick preview; mobile menu/Escape; 404 content; enquiry validation and retained edits; reduced motion; WebGL initialization; and forced context-loss recovery. No uncaught browser errors or failed HTTP responses were recorded.
- Additional actual 390 px WebGL screenshots: hero, product moment, and simplified three-product composition; no horizontal overflow. Shop and enquiry sections were also visually inspected.
- Keyboard-focused verification: 7 checks passed, zero failed (skip link, absence of hidden focus stops, keyboard menu opening, native focus containment, Escape focus restoration, and quick-preview keyboard behaviour). Results are recorded separately in ignored `qa-output/keyboard-results.json`.
- All 20 responsive hero image URLs exist; ten unique public product records.
- All 64 original photo SHA-256 hashes match the pre-processing inventory.
- Source/static-output scan: no ERP API URLs, legacy hosting URLs, private environment assignments, or key material added.
- Optional Apple Vision utility: Swift typecheck PASS. It operates locally on explicitly supplied paths and refuses output inside the original photo directory.

QA used local desktop Chrome and software WebGL at emulated viewport sizes. This is not a claim of testing a physical iPhone, Safari, or Android GPU; 60 FPS remains a device-validation target. It is not a formal WCAG certification. Apache SPA rewrite is prepared, but no Hostinger deployment was tested or performed for this project.

## Payloads

See `performance-report.json` for exact file sizes and calculated gzip sizes. Current approximate figures: 1.205 MB for all 24 image assets (including alternate product sizes, logo, OG and favicon); 137 KB for the main hero/brand/font assets; 877 KB / 235 KB gzip for lazy Three.js/Fiber; 115 KB / 45 KB gzip for motion; and 14.5 KB / 4.7 KB gzip for the secondary-route module. No individual production asset exceeds 1 MB. The 3D chunk warning is retained and disclosed rather than hidden.

## Visual-review boundaries

This completes the requested homepage review milestone, not the entire public website launch. The ten-piece public preview is intentional; all 64 originals are audited, but they are not all published. Product names are visual identifications and need a final approved public-catalogue mapping. Prices, availability, specifications, and licensed-manufacturer claims are omitted. Fine alpha edges, especially Tanjiro's base, warrant a final human retouch review. No store photographs or verified social URLs were supplied, so shop previews use abstract graphics and social links are omitted. Opening hours are not invented. Event sites have no fixed public addresses and are not listed as permanent shops.

Secondary routes are functional previews for review, with fuller catalogue treatment and cinematic detail-page polish deferred. The enquiry form deliberately prepares an explicit WhatsApp handoff; it has no submission server and claims no delivery. The Instagram Reel was unavailable, so no claim is made that its motion was inspected. Client-side metadata and sitemap are prepared; launch work should add route prerendering for social crawlers, correct server 404 statuses, final privacy review, and physical-device performance testing.

## Isolation

Only the new `anicraze-showroom/` directory was created for this task. Existing ERP application files, PHP services, migrations, database, deployment configuration, and the existing public website were not edited. Nothing was deployed, staged, committed, or pushed.
