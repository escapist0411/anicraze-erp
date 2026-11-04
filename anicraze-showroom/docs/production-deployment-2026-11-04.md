# ANICRAZE public showroom — production deployment

## Result

**LIVE — https://anicraze.com**

- Activated: **4 November 2026, 11:12:36 AM IST** (`2026-11-04T05:42:36Z`).
- Final server integrity verification: **11:18:15 AM IST**.
- Only the root public website was replaced. ERP, API, pundiapi, databases,
  subdomain mappings, DNS, credentials and unrelated applications were not changed.
- No Git staging, commit or push was performed. No rollback was required.

## Source, build and exact target

- Website: `/Users/shreyas/Work/anicraze-erp/anicraze-showroom`.
- Deployed output: `/Users/shreyas/Work/anicraze-erp/anicraze-showroom/dist`.
- Production root: `/home/u532433183/domains/anicraze.com/public_html`.
- Final output: **217 files; 11,706,112 bytes** (approximately11.16MiB).
- Dependencies were already installed correctly (`npm ls --depth=0` passed);
  no package installation or dependency upgrade was needed.
- TypeScript and fresh `npm run build`: **PASS**.
- Existing tests on the exact production bundle: **357 catalogue +104 focused
  branch checks passed; 0 failed**.
- Build inspection: no source tree, symlinks, protected-service paths, secrets,
  loopback/development URLs or local filesystem paths. All product/branch images,
  brand/logo/font, hashed JS/CSS/3D chunks, sitemap and robots assets are present.
- All **217 deployed file hashes** match the local release manifest.

Only two deployment-blocking configuration fixes were made:

1. `public/.htaccess`: public-host-only rewrite/cache rules, explicit protected
   prefix bypass, and an exact `/products` rule because `products/` is also a
   physical image folder. HTML is revalidated; content-addressed assets are
   immutable. The HTML marker was refined for Hostinger's internal rewrites
   during verification; final headers pass on every required page route.
2. `vite.config.ts`: build-only, React-Router-scoped normalization of the
   library's non-network dummy `http://localhost` origins to the canonical HTTPS
   origin. No dependency files, components, catalogue, animations, business logic
   or APIs were changed. The resulting bundle was retested.

The existing lazy3D bundle size warning remains disclosed. No unrelated redesign
or performance refactor was performed.

## Verified roots and protected boundaries

Before writes, SSH showed the root contained only `default.php`, `api/`, `erp/`
and `pundiapi/`, with no existing root `.htaccess` or symlink collision.
The served public response matched the remote `default.php` hash. The served
ERP entry matched `erp/index.html`, and an existing API public image matched
the corresponding file under `api/public/`. API GET health was healthy before
and after deployment. Existing mappings were not guessed or reconfigured.

Protected non-runtime tree metadata was recorded before activation and compared
again immediately after activation and at final verification:

| Service directory | Records | Final comparison |
| --- | ---: | --- |
| `api/` | 757 | Unchanged |
| `erp/` | 14 | Unchanged |
| `pundiapi/` | 3 | Unchanged |

Runtime storage/cache/log/temp trees are excluded from these metadata comparisons
so normal live application activity is not mistaken for a deployment write.
No protected file or directory was uploaded, synced, deleted, moved, chmodded or
reconfigured. No MariaDB connection, migration, provisioning, password operation
or business-data test was performed. Production API source was not disclosed.

## Backup and controlled release

Root-only backup:

`/home/u532433183/anicraze_backups/showroom_20261104_053547/anicraze_public_site_before_showroom_20261104_053547.tar.gz`

- Size: **5,784 bytes**; private mode0600, outside the web root.
- Contains only the old root-site `default.php`, not any protected service tree.
- Readability/integrity: `gzip -t` and `tar -tzf` **PASS**.
- SHA-256: `dcc892a6f8c1045abce7244c5cd347c5048ff751c32477bf39d0feaeb8052f84`.

The candidate was uploaded privately outside public_html and all217 checksums
were verified before activation. Static assets were copied first with explicit
api/erp/pundiapi/staging/staging-api exclusions and **no deletion**. Only then
were root `index.html` and `.htaccess` atomically activated. The old placeholder
was moved recoverably to the private release directory as `default.php.retired`.
Files are0644 and new static directories0755; protected permissions are unchanged.
No broad public_html wipe or recursive cleanup was used.

A private root-only rollback script is available in the same release directory.
It restores the backed-up placeholder and retires only the new public entry
files; it never rolls back ERP/API/databases. It was not needed or executed.

## Live HTTP and browser results

| Public route | Direct HTTPS | SPA/browser |
| --- | --- | --- |
| `/` | 200 | PASS |
| `/products` | 200, no directory redirect/listing | PASS |
| `/categories` | 200 | PASS |
| `/shops` | 200 | PASS |
| `/about` | 200 | PASS |
| `/contact` | 200 | PASS |
| `/products/kakashi-hatake` | 200, direct refresh | PASS |

**167 production browser checks passed; 0 failed.** All140 actually requested
JS/CSS/image response bodies match the release manifest SHA-256 values.
Verified fresh/session splash, logo/navigation, WebGL initialization and all ten
hero states,55-product catalogue and image decodes, Categories, six shops, About,
contact/enquiry CTA, footer, branch visuals/links and desktop/mobile layout.
Both approved branch assets remain clearly identified as illustrative concepts,
not documentary photographs of the actual branches.

- Desktop1440 and mobile390 checks: PASS.
- Branch visuals: both distinct images visible; no old abstract card artwork.
- Unexpected JS/console errors, HTTP404s, CORS/network failures: **0**.
- No API/ERP/external/mutating browser requests or form submissions.
- WebGL-off and deliberate context-loss fallback: PASS.
- Only software-renderer performance warnings and the expected deliberate-loss
  warning occurred. Testing used local Chrome/software WebGL and emulated widths,
  not a physical-device or60FPS certification.

Live proof is saved locally under `qa-output/production-2026-11-04/`, including:

- `live-home-1440.png`, `live-home-390.png`
- `live-home-branches-1440.png`, `live-home-branches-390.png`
- catalogue/detail and selected hero captures
- `results.json`, `release-manifest-match.json`

## HTTPS and caching

- HTTPS certificate verification succeeded without insecure bypasses.
- `http://anicraze.com` redirects to `https://anicraze.com`.
- `https://www.anicraze.com` serves the same entry-file hash successfully;
  canonical metadata remains `https://anicraze.com`.
- Root/index and every tested SPA page return
  `Cache-Control: no-cache, max-age=0, must-revalidate`.
- Hashed JS/CSS and content-addressed images return
  `Cache-Control: public, max-age=31536000, immutable`.
- Hostinger's public HTML cache status is DYNAMIC. No global cache purge, DNS,
  hosting/subdomain reconfiguration or ERP/API cache change was needed.

## Protected-service final checks

- `https://erp.anicraze.com/`: **HTTP200**, same existing ERP entry hash as before.
- `https://api.anicraze.com/api/v1/health`: **HTTP200**, `{"status":"ok"}`.
- api/, erp/, pundiapi/: **untouched**, metadata comparisons pass.
- MariaDB, ERP secrets/migrations/accounts and business records: **untouched**.

## Git and stop point

Exact `git status --short` is saved in
`qa-output/production-2026-11-04/git-status-short.txt`. The showroom remains
untracked, and the pre-existing unrelated ERP modifications/SQL backup remain
unchanged. The tracked-diff fingerprint still matches the pre-deployment state.
The index is empty; HEAD remains `0b151b21702b5f98ebaa5ab4856e6d40065dae5b`.

**Nothing unrelated was staged, committed, pushed, restored or deleted.**
Deployment and live verification are complete. Stopped before any Git commit.
