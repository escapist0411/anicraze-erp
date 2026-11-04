# ANICRAZE public website — first review milestone

Historical first visual milestone. The approved homepage remains; current complete-catalogue scope and verification are documented in `product-asset-audit.md`.

## Assets and selections

64 real JPEGs discovered (6,046,441 bytes), 55 unique hashes, no transparent originals. All were visually inspected in four numbered contact sheets and classified in `asset-inventory.json` / `asset-audit.md`. Existing brand logo and the public phone number were reused. No real shop photography or verified social profile URLs were available.

Ten homepage objects: Kakashi, Naruto, Nezuko, Luffy, Goku, Rengoku, Tanjiro, Zoro, Sanji, and Itachi. They provide distinct poses, colour palettes, and silhouettes; the audit explains each choice. Local foreground extraction plus limited matte cleanup produced transparent, metadata-free 480/960 px WebP variants. The original 64 image hashes remain unchanged. One real figure-set photo supplies a separate category preview. No products, prices, sizes, or availability claims were invented.

## Routes and components

Routes: `/`, `/products`, `/products/:slug`, `/categories`, `/shops`, `/about`, `/contact`, `/privacy`, and a catch-all 404. The ten-product gallery and supporting pages are review shells; fuller secondary-page treatment follows visual approval.

Principal components: Splash, Navigation/mobile dialog, Footer, Showroom/SceneBoundary, HeroScene/Scene/ProductPlane, ProductImage, Reveal, ProductPreview, and the page templates. The homepage includes all nine requested milestone elements, plus a short brand statement. Application, data, motion, and spatial rendering are separated within the new directory.

## Spatial rendering and responsiveness

React 19 + TypeScript + Vite; lazy React Three Fiber/Three.js scene; GSAP ScrollTrigger on native scrolling. Ten real cutouts occupy image planes with controlled depth, scale, rotation, opacity, and pointer response. The closing desktop composition uses ten objects; mobile deliberately uses three complete objects. No generated merchandise models, scroll hijacking, or autoplay carousel.

Device strategy: mobile image variants, capped DPR, fewer simultaneous objects, responsive navigation drawer, touch-sized controls, lazy route modules and texture loading, demand rendering, visibility gating, texture disposal, and a DOM fallback. Reduced motion skips the intro and camera choreography while keeping the content available. All ten selected objects remain browsable through the collection route.

## Verification and payload

Production build/TypeScript PASS. Browser suite: 88 passed / 0 failed across 1440, 1280, 1024, 768, 430, 390, and 375 px. Separate keyboard suite: 7 passed / 0 failed. Actual mobile WebGL views and the final desktop/mobile compositions were visually inspected. No uncaught browser errors or failed HTTP requests were found in the main suite. Direct refresh, 404 content, filters/search, dialogs, form validation, retained enquiry edits, reduced motion, and forced context-loss fallback passed.

Approximate production payload: all images 1.205 MB; critical hero/logo/font 137 KB; lazy 3D 877 KB raw / 235 KB gzip; motion 115 KB raw / 45 KB gzip; secondary pages 14.5 KB raw / 4.7 KB gzip. No production asset exceeds 1 MB. Exact JS chunks and image sizes are in `performance-report.json`. No 60 FPS claim is made from software-rendered Chrome: physical-phone and Safari performance still need verification.

## Limits and follow-up scope

The full 64-photo catalogue needs approved identity mapping and further processing. Fine cutout edges need final retouch review, and real store photography/social URLs are still missing. Event records have no fixed public addresses. No opening hours or prices are published. The enquiry uses a clearly disclosed, visitor-controlled WhatsApp handoff and has no submission server. Social-crawler prerendering, server 404 status handling, launch privacy review, real-device testing, and full secondary-page polish remain future phases. The Instagram Reel could not be accessed.

## Files and Git

Only `anicraze-showroom/` was added by this task. It contains its own package/lockfile, Vite/TypeScript setup, source, public derivatives/branding, image-preparation utilities, QA scripts, and audit/architecture/performance documentation. `node_modules/`, `dist/`, generated QA evidence, and TypeScript build state are ignored within this directory.

The task directory is intentionally untracked; `git diff --stat` does not list untracked additions. The task-scoped `git status --short` is `?? anicraze-showroom/`. Existing tracked ERP differences remain unchanged. An exact final repository diff-stat/status snapshot is retained locally at `qa-output/git-state.txt` for the owner to inspect. Nothing was staged, committed, pushed, or deployed.
