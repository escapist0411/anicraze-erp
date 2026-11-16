# ANICRAZE public showroom production release

Published: **16 November 2026, 11:30:30 IST / 06:00:30 UTC**. Target: <https://anicraze.com> only. The client explicitly approved the current supplied-photo refinements and authorized publication, verification and showroom-only source control.

## Deployment and integrity

- Verified document root: `/home/u532433183/domains/anicraze.com/public_html`.
- Lockfile-consistent installed dependencies verified; TypeScript and Vite production build passed with `npm run build -- --configLoader runner`. Existing large 3D-chunk advisory remains; no redesign was made.
- Release:197 files,11,898,899 uncompressed bytes; archive10,884,620 bytes, SHA-256 `312206f46a905d36c671f7f04d8d055961f436ffb6e1455220977f6157fc2998`.
- All197 deployed origin files passed SHA-256 verification. Entry HTML: `e8840bfb0f407b02392064384c07d0007294a7b9d9992f81968a9b2ea6b91e58`.
- All196 public HTTP files returned200:195 exact SHA-256 matches. Hostinger recompresses `brand/og.jpg`; its origin matches, dimensions remain1200×630 and RGB mean absolute differences are0.157/0.150/0.168 out of255. Visual content verified; no unresolved integrity error.
- All168 approved product WebPs match over HTTPS. Images, fonts, logo and branch visuals are present;179 required image/font references resolve.
- Release packaging excludes188 unreferenced retired WebPs from the build. `/products/figure-sets.webp` remains because Categories uses it. The Git source retains retired assets; existing server hashes remain for cached clients/rollback. No deletion sync was used.
- Only public static files were synced. `index.html` and `.htaccess` were replaced after asset upload. Explicit exclusions protect `api/`, `erp/`, `pundiapi/`, `staging/` and `staging-api/`.

## Fresh rollback backup

Path: `/home/u532433183/anicraze_backups/image_upgrade_20261116_055511/anicraze_public_before_image_upgrade_20261116_055511.tar.gz`.

-10,684,103 bytes;217 public-static-file archive members, validated readable.
- SHA-256: `c9c85817d465d8d808f17a2d38e993c2be993b035e7bf9a5ee40019df0864a9e`.
- Protected applications/database excluded. No rollback required.

## Acceptance evidence

| Check | Result |
| --- | --- |
| Original photographs |64/64 source SHA-256 preserved;55 unique presentations,9 exact repeats |
| Selected product images |168 responsive WebPs;55 catalogue products;10 homepage figures |
| Local catalogue/browser |357 passed /0 failed |
| Local navigation/branch |104 passed /0 failed |
| Live catalogue/browser |357 passed /0 failed |
| Live navigation |58 passed /0 failed |
| Live intro |Logo and Skip intro verified at1440px and390px; automatic completion also passes |
| Live public routes |Home, Products, Categories, Shops, About, Contact and Kakashi detail:HTTP200; direct refreshes pass |
| Desktop/mobile visual QA |1440×960 and390×844:ten heroes, scale/cutouts, catalogue, search/filters, detail, categories, retail visuals, shops, about, enquiry controls, footer |
| Browser console/network |No uncaught exceptions, console errors, failed requests, unexpectedHTTP errors, mixed content or CORS errors in normal navigation |
| 3D resilience |WebGL initialization, explicit-off fallback, context-loss recovery and reduced-motion behavior pass |
| Browser image integrity |106 refined-image response bodies match release SHA-256 during navigation; all168 independently verified overHTTPS |
| Caching |HTML:no-cache/max-age0/must-revalidate;181 checked content-addressed runtime assets:immutable |
| HTTPS/www |HTTPS works;existing www behavior preserved, serving the same release |
| ERP |<https://erp.anicraze.com/>:HTTP200 |
| API |<https://api.anicraze.com/api/v1/health>:HTTP200,`{"status":"ok"}` |
| Protected directories |`api/`, `erp/`, `pundiapi/` application-file metadata digest unchanged |
| Database |No database commands, credentials, transactions or changes |
| Security |Source/build secret scans passed;no localhost/development paths in production runtime;no external review photographs shipped |

Protected application metadata SHA-256 before/after: `af5cd948fda5ecc66a4684932d46aea1853ebf0c639801e28dd40da98223e172`. The metadata comparison excludes runtime storage, uploads, logs, caches and temporary files to avoid treating normal service activity as a source deployment.

Read-only browser tests never submitted enquiries or business transactions. Early supplemental test attempts were corrected for the splash's automatic dismissal, the approved two retail visuals and lazy route rendering; the final runs above pass. No production application changes were needed for those test-harness corrections.

## Source control and reproduction

Only showroom source, selected derivatives, image-generation scripts and image/release documentation belong to this release. Parent ERP changes and the untracked SQL backup remain pre-existing and untouched. Their tracked diff fingerprint remains `d2ae31963862727b3cf666d465b9abae8a067ad9484238d30bed1df55b1a3fb3`.

Build inputs compared against the deployed isolated candidate:395 files,0 mismatches. To reproduce the deployed package, build the showroom with the same lockfile/toolchain, then omit the188 retired, unreferenced flat image files recorded in the private release manifest. All197 retained file hashes must match the manifest; a normal build also includes those historical source assets.

Private QA evidence, deployment manifest and checksums are retained locally under ignored `qa-output/production-2026-11-16/`. They are not part of the website upload or Git commit. GitHub commit/push identity is reported separately after the final staged-content audit and source reproduction.

No DNS, Hostinger application mappings, ERP/API configuration, accounts, MariaDB, Render, Neon or Netlify settings were changed.
