<p align="center"><img src="docs/assets/banner.png" alt="ANICRAZE ERP banner" width="100%"></p>

# ANICRAZE ERP

This private EvoTech IT Services repository contains the internal ANICRAZE ERP. It supports nine shops and a central Godown, with barcode-led cataloguing, inward stock, transfers, POS, wholesale credit and reporting. The [private commerce workspace](https://github.com/escapist0411/anicraze-commerce) is the onboarding repository for storefront and mobile development.

## Layout and deployment

| Path | Purpose |
|---|---|
| `frontend/` | React, TypeScript and Vite ERP UI |
| `hostinger-api/` | PHP API, MariaDB migrations, tests and operational tools |
| `anicraze-showroom/` | Existing React/Vite customer-facing showroom source |
| `public-website/` | Older public-site source |
| `backend/` | Legacy FastAPI/PostgreSQL reference |
| `database/` | Legacy schema reference |
| `docs/` | Architecture, permissions and operating notes |

Hostinger serves the [ERP](https://erp.anicraze.com) and [API health endpoint](https://api.anicraze.com/api/v1/health). The PHP runtime persists business data in MariaDB. Staff JWT access tokens and rotating refresh sessions carry role and shop scope. The API enforces warehouse and location boundaries for the catalogue, POS, inventory and invoice documents. Wholesale invoices, payments, allocations and ledgers use separate tables. WhatsApp invoice delivery and the 11 PM IST owner report are separate production workflows.

The deployed ERP and showroom contain revisions that are ahead of this repository's published code. Use an EvoTech-reviewed release bundle for production parity. The checkout is a starting point for local development, not a deployment bundle.

## Local development

Install PHP 8.3 or later with PDO MySQL, GD, mbstring and zip, Composer 2, MariaDB, Node.js and npm. Follow [ERP local development](docs/ERP_LOCAL_DEVELOPMENT.md) for environment setup, migrations, catalogue and local staff provisioning, server startup and tests. For the older FastAPI project see the [legacy backend README](backend/README.md).

Find internal endpoints in the [PHP route catalogue](hostinger-api/src/Http/RouteCatalog.php) and the [permission audit](docs/hostinger-active-api-surface.md). For the proposed customer-facing API and fully synthetic commerce database, use the private commerce workspace.

## Contributions and release boundaries

Create a branch for each task and submit a pull request. Review staged content and run a redacted secret scan, PHP smoke tests and the applicable frontend build. Keep local environment files, database dumps, logs, private documents and customer exports outside Git. Open an internal security issue privately if you find a credential or customer record in Git history.

Use isolated staging and verified backups for release testing. EvoTech reviews deployment manifests and approves production changes. See [handover security boundaries](docs/HANDOVER_SECURITY.md) before granting access or sharing source.
