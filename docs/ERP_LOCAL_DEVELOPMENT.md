# ERP local development

Use PHP 8.3+, Composer 2, Node.js and npm, with a dedicated MariaDB server running locally. This walkthrough targets the Git checkout's schema and does not claim production V3 parity.

1. Create a MariaDB database named `anicraze_phase5b_handover` and grant an isolated local user access only to that database.
2. Run the following from the repository root.

   ```sh
   cd hostinger-api
   composer install
   cp .env.example .env
   ```

3. In the ignored `.env`, configure your local database credentials and a new `APP_SECRET` of at least 32 characters. Keep mail, external automation and WhatsApp disabled. Keep `ANICRAZE_DEPLOYMENT_TARGET=local` and confirm the disposable database name.
4. Apply the exact migrations in this checkout and run the stock catalogue seed if you need catalogue data. For fully synthetic commerce data, use the separate commerce fixture.

   ```sh
   ALLOW_SCHEMA_MIGRATION=1 php database/migrate.php
   ALLOW_CATALOG_IMPORT=1 php database/import_catalog.php
   php tests/smoke.php
   ```

5. For local-only staff sign-in, set unique generated passwords for each account expected by [the provisioning script](../hostinger-api/database/provision_accounts.php). Use the variables listed there and run `ALLOW_ACCOUNT_PROVISIONING=1 php database/provision_accounts.php`. Keep provisioning disabled outside this bootstrap command.
6. Start the PHP API from `hostinger-api/`.

   ```sh
   php -S 127.0.0.1:8000 public/index.php
   ```

7. In a second terminal from the repository root, start the frontend.

   ```sh
   cd frontend
   npm ci
   VITE_API_URL=http://127.0.0.1:8000/api/v1 npm run dev -- --host 127.0.0.1 --port 5173
   ```

Open [the local ERP](http://127.0.0.1:5173/). If requests fail, check [local API health](http://127.0.0.1:8000/api/v1/health), CORS origin, PDO extensions, and the local database identity. Frontend types can be checked with `npx tsc -b` from `frontend/`. Database integration tests require the specific isolated fixture database names checked by those tests. For production parity, use an authorized release source package and a synthetic database.
