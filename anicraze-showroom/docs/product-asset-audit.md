# Complete catalogue and image-refinement review

Local review milestone, 22 October 2026. The approved ANICRAZE homepage direction is retained. Ten products are homepage curation only, not the catalogue limit. This separate static showroom has no ERP/API/database connection. Nothing was staged, committed, pushed or deployed.

## 1–6. Source coverage and accuracy

| Requested measure | Verified result |
| --- | ---: |
| Source photographs found and individually reviewed | 64 |
| Usable source photographs | 64 |
| Unique catalogue presentations displayed on `/products` | 55 |
| Byte-identical duplicate files excluded from extra cards | 9 |
| Unique presentations confidently identified | 52 |
| Generic identities awaiting confirmation | 3 |
| Unique presentations flagged for manual retouch/reshoot consideration | 33 |
| Rejected/unusable photographs | 0 |
| Action Figures / Figure Sets | 47 / 8 |
| Final usable cutouts / retained-photo fallbacks | 43 / 12 |

All 64 original SHA-256 hashes still match the initial inventory. “55 presentations” does not certify 55 orderable SKUs: shared scenes, sets and composite photographs appear once without inventing individual products, package quantities or availability. No distinct poses, colourways or different sculpts were merged. No independently verified alternate photographs exist, so galleries are supported by the schema but not fabricated.

Exact duplicate groups, source indices: **10/45/59, 13/60, 19/63, 23/37, 24/62, 25/61, 26/47, 27/40**. Every repeat retains its filename, hash and primary-product reference in the central manifest.

| Source | Public label | Reason for manual identity confirmation |
| --- | --- | --- |
| 36 | Striped demon warrior · raised hand | Printed MUZAN label conflicts with the sculpt. |
| 38 | Long-haired demon swordsman · purple blades | Printed DAKI label conflicts with the depicted figure; not a duplicate of source 34. |
| 44 | Cloaked dual-blade figure | Franchise label is supplied, but exact character identity is not established. |

Source filenames and per-source reasoning are in `src/data/catalogue.json`, `scripts/catalogue-annotations.json` and `product-identity-review.md`. Source 3 is identified as Vegeta after full-resolution review, correcting the earlier vague identification. No ERP IDs, stock or private product records are used.

## 7–11. Derivatives and measured payloads

- **168 WebP exports**: 156 catalogue variants plus 12 special homepage variants; six heroes share catalogue files. Largest image: **206,464 bytes** (Hulk/Hulkbuster paired composition).
- Thumbnail/card/detail longest-edge targets are 360/760/1280 px, each capped at native crop/mask resolution. Some sources therefore have only two useful exports. Actual pixel widths, not nominal target sizes, are used in `srcset`. Detail pages use the largest available derivative with responsive selection.
- Unique source originals total **5,314,713 bytes**; one largest catalogue derivative per presentation totals **4,054,398 bytes**, approximately **23.7% smaller**. All alternate sizes and special hero exports total **8,224,448 bytes**. Storage grows because several resolutions are retained; this is not an all-files compression claim. The complete static build also retains older first-milestone assets that are not globally requested.
- All ten full-resolution hero files total **705,252 bytes**; the mobile scene's selected hero files total **552,902 bytes**. First hero + logo + font: **113,860 bytes**.
- Cold local homepage at 1440×960, intro skipped and lazy WebGL settled: **1,615,626 decoded response-body bytes**, including **255,558 image-response bytes** across five image responses. This counts cache/texture responses too; it is not an HTTP wire-transfer figure. The 877,255-byte 3D dependency remains separately lazy-loaded (**235,504 bytes calculated gzip**). The full catalogue data/UI chunks are not requested on Home.
- Cold `/products` at 1440×960 before scrolling: **947,288 decoded response-body bytes**, including **496,576 image bytes**, 10 catalogue image requests and 22 total requests. Native lazy loading may prefetch images near the viewport. It does not fetch all 55 products or initialize WebGL. Only 24 cards are initially rendered; the rest appear on Load more.

`catalogue-asset-metrics.json`, `performance-report.json` and ignored `qa-output/catalogue/results.json` contain exact measurements. Bytes are local file/decoded response-body sizes, not a Hostinger compression or device-performance guarantee.

## 12. Catalogue UX

Name/franchise/category search, supported category buttons, all populated franchise options, combined filters, URL query persistence, dynamic results count, reset, empty state, 24-card progressive loading, native-dialog quick previews, real detail links and enquiry handoff. Only Action Figures and Figure Sets are offered; no unsupported Cars/Keychains filters were invented. Existing `?universe=` homepage links remain compatible. Category cards now open the corresponding full-catalogue filter.

The catalogue is independently lazy-loaded. Responsive `srcset`/`sizes`, async image decoding, native lazy loading, content-visibility and restrained fine-pointer tilt are implemented. Motion respects reduced-motion preferences. No checkout, stock feed, prices or automated message sending were added.

## 13. Product details and image treatment

Every usable presentation has a detail route, largest-available image, descriptive accessible text, franchise/category links and product-prefilled enquiry action. Gallery arrays are ready for future verified alternate photos; duplicate files are not fake gallery slides. Unknown slugs have a clear missing-piece state.

Each source has individual crop/brightness/contrast/saturation/sharpening decisions, conservative edge-colour decontamination and native-size resampling. One slightly warm source receives a tiny reviewed relative colour shift; there is no blanket aggressive colour treatment. Content-hash filenames provide cache-safe updates.

Automatic masks were inspected against originals. Photo fallbacks preserve missing clear bases, plinths, alternate heads/hands or group members: sources **3, 4, 5, 12, 18, 30, 36, 39, 51, 52, 53, 58**. Packaging and multi-subject cutouts are used only when all pictured merchandise survived. The `clean` isolation flag means a usable reviewed cutout, not perfect studio retouching.

For the ten approved heroes, source 18's base was restored from original-source RGB using a restricted matte; source 30 received table-edge cleanup; source 39 remains a main-sculpture editorial crop while its catalogue photo preserves the extra head. Goku's cinematic hero remains figure-only: the complete clear stand is preserved in its catalogue photo, and transparent-plastic isolation remains a manual-retouch recommendation. This limitation is explicit, not claimed as complete isolation.

## 14. Desktop/mobile visual review

Reviewed Products/home/detail at 1440 and 390 px, plus wide/tall/photo detail cases and quick previews. All ten actual WebGL story positions were captured and inspected at both widths; separate fallback captures were also checked. Native 375 px/tablet layouts were exercised. No horizontal overflow or broken image URLs were observed.

Visual QA found and fixed intrinsic-grid image overflow in detail/preview panels, mobile Zoro sword/base clipping and mobile story-image/copy overlap. Object-aware mobile fit changed only necessary image positioning/scale; the approved intro, desktop composition, homepage sections, navigation, shops, typography and footer remain intact. Settled captures avoid judging mid-animation frames.

Screenshots/results are local and ignored under `qa-output/catalogue/`, including `products-1440.png`, `products-390.png`, `detail-1440.png`, `detail-390.png`, `home-1440.png`, `home-390.png`, all 20 `hero-NN-WIDTH.png` views and the two hero contact sheets.

## 15. Files changed

Only `anicraze-showroom/` is in scope:

- New catalogue pages/components/data: `src/pages/Products.tsx`, `src/pages/CatalogueDetail.tsx`, `src/components/CatalogueImage.tsx`, `src/catalogue.css`, `src/data/catalogue.ts`, `src/data/catalogue.json`.
- Focused existing UI/data changes: `src/pages/PreviewPages.tsx`, `src/components/ProductImage.tsx`, `src/components/Showroom.tsx`, `src/three/HeroScene.tsx`, `src/styles.css`, `src/data/products.json`, `index.html`, `public/sitemap.xml`.
- New derivative folders: `public/catalogue/` and `public/hero/` (168 files).
- Pipeline/checks: `scripts/build-catalogue.py`, `scripts/extract-catalogue.swift`, `scripts/check-catalogue.py`, `scripts/catalogue-annotations.json`, `scripts/catalogue-qa.mjs`, updated `scripts/performance.mjs` and `package.json` QA command.
- Documentation: this audit, `product-identity-review.md`, `catalogue-asset-metrics.json`, refreshed `performance-report.json`, showroom README and clear historical markers in prior milestone reports.

## 16. Build and test results

| Check | Result |
| --- | --- |
| Current browser suite | **357 passed / 0 failed** |
| All 55 direct detail routes / refresh | PASS |
| All 156 catalogue responsive-image URLs | PASS |
| Actual WebP metadata and native-size limits, including special heroes | 168 / 168 PASS |
| Original SHA-256 integrity | 64 / 64 PASS |
| Search/category/franchise/combined/reset/empty state/count | PASS |
| Keyboard dialog/menu focus and mobile tap targets | PASS |
| Desktop/tablet/mobile widths | 1440, 1280, 1024, 768, 430, 390, 375 PASS |
| Detail/modal image containment | PASS |
| Reduced motion / WebGL-off / context-loss fallback | PASS |
| Home stays free of full catalogue chunks | PASS |
| Uncaught browser errors / unexpected HTTP errors | 0 / 0 |
| TypeScript + Vite production build | PASS |
| Swift extractor typecheck / Python image-validation script | PASS |
| Focused secret and ERP/external-runtime dependency scan | No matches |

Testing used installed local Chrome with software WebGL and emulated viewport sizes. It is not physical iPhone/Safari/GPU validation, a 60 FPS guarantee or a formal accessibility certification. The existing lazy 3D chunk-size warning is disclosed rather than suppressed. The legacy first-milestone browser script assumes a ten-card catalogue and is not the current acceptance suite; `npm run qa` now runs the manifest-based suite.

## 17. Remaining limitations

Three names need client confirmation. Thirty-three presentations retain source limitations/fine-edge retouch/reshoot flags; these are not rejected images. JPEG detail cannot be recovered through sharpening, and transparent plastic cannot be reliably isolated automatically in all photos. Retained photos can include embedded supplier text when removing it would remove merchandise; that text is not adopted as verified specifications/pricing. No gallery grouping was fabricated.

Physical-device performance/Safari validation, real hosting SPA rewrite verification, crawler prerendering/server 404 status and final public-launch content review remain future work. Local direct-route refresh works and existing Apache SPA rules remain prepared. No host was accessed for this task.

## 18–19. Git diff/status and safety

The entire separate showroom remains **untracked** (`?? anicraze-showroom/`), so root `git diff --stat` does not include its contents. Root tracked diff remains the pre-existing **25 files changed, 466 insertions(+), 147 deletions(-)**; those ERP changes were not modified. The Git index is empty and HEAD remains `0b151b21702b5f98ebaa5ab4856e6d40065dae5b` on `main`.

Exact `git status --short`, `git diff --stat` and empty staged-stat output are saved locally in ignored `qa-output/catalogue/git-state.txt`. Existing untracked SQL backup, deployment ZIPs, source photographs and unrelated ERP changes remain present and untouched. They were not copied, staged, committed, deleted or restored. All new work stays inside the separate showroom; the Sites workflow was kept local-only without registration, source synchronization or publishing.

**Status: ready for local visual review. Not a production deployment.**
