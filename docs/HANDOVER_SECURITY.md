# Handover security boundaries

Keep the ERP repository restricted to EvoTech staff responsible for internal operations. Onboard the named developer to the private [commerce repository](https://github.com/escapist0411/anicraze-commerce). Use least privilege for GitHub, hosting, deployment and integration access. All configuration and webhook credentials stay in approved private storage.

Public visibility was removed on 26 December 2026. Previously published commits can persist in other copies. A legacy loopback sign-in example in `backend/README.md` contained fixed sample credentials and has been removed from the current documentation. Treat those strings as public and rotate any account that reused them after coordinating service dependencies. Do not distribute local environment files, staging SSH keys, reset receipts, database dumps, invoice exports or deployment archives. Confirm the scope of any old copies with the owner. A history scan covers reachable Git objects and available GitHub surfaces, not downloads outside the account or credential reuse in production.

Keep dependency alerts enabled. Require pull requests, review, automated checks, and owner-approved staging in the team workflow. Private repository enforcement and GitHub secret scanning depend on the active GitHub plan. Local scans, CI and owner review are compensating controls where server-side enforcement is unavailable.

The checkout's PHP dependency audit reports advisories in `masterminds/html5`, `smalot/pdfparser`, and `vlucas/phpdotenv`. Review fixed versions against the deployed lockfile in a separate staging rehearsal before releasing PHP changes. Keep deployment and access restricted while that work is open.
