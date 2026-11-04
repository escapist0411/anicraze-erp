# Homepage branch imagery — provenance and replacement notes

Prepared 4 November 2026, for local screenshot review only. No deployment,
commit, push, ERP/API change or database operation is part of this task.

## Why the photographs were not previously visible

The rendered homepage is `src/pages/Home.tsx`. Its “in the real world.” section
directly rendered `.architectural-scene`, `.arch-window`, `.arch-floor` and a
location-pin icon. No shop-photo URL was referenced by those cards. Updating
unconsumed data or adding an image file alone could not affect that markup.
This change replaces that actual DOM with responsive `<img class="branch-photo">`
elements and removes the obsolete illustration CSS.

## Local asset search

Read-only search covered the full repository, including hidden/ignored image
directories (excluding dependency/vendor/version-control internals), 2,805 files
and 763 images. All 64 supplied product JPEGs were visually reviewed; they show
products, not shops. Other images were branding, barcodes, product derivatives,
QA screenshots/PDF renders, and five 2×2 test images. Relevant archive inventories
and neighbouring project/Downloads filenames were also checked. No usable
client-owned Elpro or Westend branch photographs were found. No product photo
was relabelled as a shop photo and no database backup contents were read.

## Exact assets used

Both are **temporary AI-generated, photorealistic retail concepts**, made using
the built-in image-generation tool at the user's explicit request for a fallback.
They are neither client-owned documentary branch photographs nor downloaded stock
photographs. They do not establish the appearance, fittings, inventory, scale or
stock availability of either actual branch. No real branch architecture was
referenced, and no ANICRAZE signage/logo was fabricated into the imagery.

| Card | Temporary concept | Project source PNG (not shipped) | Public WebP stem |
| --- | --- | --- | --- |
| Elpro City Square Mall / Chinchwad | Warm oak-and-glass mall storefront, visible collectible shelves | `assets/branches/elpro-retail-concept-source.png` | `/branches/elpro-retail-concept-5ffbad98f3-*w.webp` |
| Westend Mall / Aundh | Different ivory-and-charcoal open retail interior with display island | `assets/branches/westend-retail-concept-source.png` | `/branches/westend-retail-concept-5c42ed7347-*w.webp` |

Original generated PNGs remain unchanged, with project copies outside `public/`.
Only optimized local WebPs ship in the static build. There are no third-party
hotlinks, Google/Instagram/Justdial assets, or external stock-license claims.
The full generation prompts are recorded in `branch-image-prompts.json`.

## WebP derivatives

All images retain the 1536×1024 source composition, use high-quality downsampling,
and never upscale. Each image has 640×427, 960×640 and 1440×960 variants, quality84.
Actual source hashes and export byte counts are in `branch-image-metrics.json`.

| Branch | 640w | 960w | 1440w |
| --- | ---: | ---: | ---: |
| Elpro concept | 71,688 B | 138,188 B | 256,600 B |
| Westend concept | 50,884 B | 97,776 B | 182,440 B |

Every branch image is below 300 KB. All six variants together add 797,576 bytes;
the browser selects the appropriate variant rather than loading all six.
`scripts/prepare-branch-images.py` reproduces optimization without changing the
source PNGs. Filenames include source-hash prefixes for cache-safe replacement.

## Presentation and visitor honesty

The approved two-card layout, 340px desktop / 270px tablet / 290px mobile image
heights, labels, arrows and typography remain. Images fill the frame at full
opacity with `width:100%`, `height:100%`, `object-fit:cover`; individual
object-position values keep merchandise visible. Fine-pointer hover scales
approximately1.03 over700ms; reduced motion disables it. No illustration, pin,
grid, border or excessive overlay remains over the photographs.

The section includes a discreet text note: “Retail visuals are illustrative,
not photographs of these branches.” Image alt text also identifies the concepts
as illustrative. There is no ugly “placeholder” label or overlay on the photos.

Cards navigate to `/shops#elpro-city-square-mall` and `/shops#westend-mall`;
the matching Our Shops records provide actual public address/enquiry actions.
Only location anchors needed for that interaction were added.

## Required replacement before documentary use

Replace each concept with a verified client-owned photograph when supplied.
Update the corresponding `src/data/branch-images.ts` URLs, alt text and provenance
record. Preserve the original client photographs and generate new cache-safe
derivatives. Remove the illustrative note only when both cards use verified
actual branch photos. Do not silently call these concepts actual shop photos.

## Local visual acceptance

Fresh local screenshots are generated at:

- `qa-output/branches/home-branches-1440.png`
- `qa-output/branches/home-branches-390.png`

The mobile capture intentionally includes the full section so both stacked
cards remain visible without altering the approved one-column layout.
Focused browser results are recorded in `qa-output/branches/results.json`.
This evidence is local-only and ignored by Git.

### Verified result — 4 November 2026

- Focused browser regression: **104 passed / 0 failed** against the actual
  showroom at `http://127.0.0.1:4174`.
- Both new branch images decode, remain fully visible at opacity1, use distinct
  local sources and object-fit cover, and preserve the two-column desktop /
  one-column mobile card layout. Desktop hover reaches approximately1.03.
- Both cards navigate and scroll below the fixed header to their corresponding
  Our Shops records. Splash/session behaviour, ten-product hero/WebGL, explicit
  image fallback, Products, Categories, Our Shops, About and Let's talk pass.
- Browser errors:0; console errors:0; failed HTTP responses:0; external/API/
  mutating requests:0. No form was submitted or message sent.
- Screenshots were visually inspected: desktop1440×979 and mobile390×1346.
  Full-section captures use the section's height to show both cards without
  compositing a fixed header across a photograph. No image/DOM/CSS was hidden
  for the screenshots. Interaction/layout checks separately use1440×960 and
  390×844 viewports. This is local Chrome testing, not a physical-iPhone claim.
- TypeScript: **PASS**. Actual project `npm run build`: **PASS**. The unchanged
  lazy 3D bundle warning remains; no unrelated performance refactor was made.
- Final local build: `/Users/shreyas/Work/anicraze-erp/anicraze-showroom/dist`.
  **217 files;11,704,648 bytes (11.16MiB)**. No source PNG is shipped in dist.
- Current full `git status --short` is saved in ignored
  `qa-output/branches/git-status-short.txt`. Showroom remains untracked;
  nothing is staged. Existing unrelated ERP modifications and the SQL backup
  remain untouched. Their tracked diff fingerprint is unchanged.

Stop point: local review only. No production, ERP API, database, DNS, hosting,
commit or push action was performed.
