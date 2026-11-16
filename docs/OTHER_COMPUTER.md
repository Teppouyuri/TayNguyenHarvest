# Run Tây Nguyên Harvest on another computer

For the provided ZIP and detailed manual troubleshooting, start with [START_HERE.md](../START_HERE.md). Extract it completely, open a terminal in `khuong-test` (the folder containing `package.json`), and skip the Git clone command below. Git is only required for the clone/update method. All 13 photographs and the SVG logo are bundled locally; no image download step is required.

## What the other person installs

- Git.
- Node.js **22.13 or later** with npm (Node 22 LTS recommended).
- **Docker Desktop**, running, for the full database/Auth/Storage mode. A separate PostgreSQL install and Supabase cloud account are not required. The full stack downloads multiple images and Supabase recommends at least 7 GB RAM for all services.

The commands below work in macOS/Linux terminals and Windows PowerShell with Git, Node and Docker Desktop installed. Windows should use Docker Desktop's Linux-container/WSL2 backend. Windows execution has not been verified on a Windows machine in this task.

## Copy these commands: full local database mode

```sh
git clone --branch feat/tay-nguyen-harvest https://github.com/Teppouyuri/TayNguyenHarvest.git khuong-test
cd khuong-test
npm run setup:local
npm run dev
```

The **setup script is `scripts/setup.mjs`**. It installs exact locked dependencies, starts the pinned Supabase CLI stack, applies pending local migrations without resetting data, and writes local URL/keys plus a random scheduler secret directly into ignored `.env.local`. It never prints keys, asks for a sender password, creates an admin password, deploys, links a cloud project or changes OS protections. On the first fresh stack, Supabase applies the supplied seed (12 products and 24 fixed-weight variants).

Setup preserves unrelated `.env.local` settings and refuses to overwrite hosted Supabase or hosted app configuration. Logs are kept in ignored `.data/` with private file permissions where supported; they may contain local credentials, so inspect them only on your computer and do not share them. If Docker is not ready or CLI startup fails, fix that environment issue and rerun; the script does not use `db reset` or ignore health checks.

Then open:

| Service                | Local URL              |
| ---------------------- | ---------------------- |
| Website                | http://127.0.0.1:3000  |
| Supabase Studio        | http://127.0.0.1:54323 |
| Local Auth email inbox | http://127.0.0.1:54324 |
| API                    | http://127.0.0.1:54321 |

`npm run dev` explicitly uses Webpack because Turbopack stalled during this project's local first-page check.

In a **second terminal** in the same project, run:

```sh
npm run jobs:local
```

This calls the local reservation-expiry and email-queue endpoints every minute using the private cron secret, without printing it. Keep it running while testing online payment reservation expiry. Email dispatch does nothing until Resend is configured; if configured, this worker can send queued order confirmation emails through that provider. Ctrl+C stops the worker.

## Quick demo without Docker/database

Use a separate clone or a workspace with no active Supabase configuration:

```sh
npm run setup:demo
npm run dev
```

This runs the labeled in-memory simulator. Accounts, farmer/admin operations and persistent PostgreSQL orders require full local mode. Demo setup will not erase existing Supabase variables to switch modes.

## Create accounts and assign roles

1. Open `/tai-khoan` and register a customer using a test email. Open its confirmation message in the **local inbox**, not your real mailbox. No sender username/password is required for this local Auth mailbox.
2. In Studio, check `public.products` (12 seeded products), `public.variants` (24 seeded variants), and `public.profiles` after signup.
3. To test farmer/admin screens, create separate accounts through the app. In Studio's SQL editor, a trusted local database owner can assign roles with the actual Auth user UUIDs:

```sql
update public.profiles set role = 'admin' where id = '<admin-user-uuid>';
update public.profiles set role = 'farmer' where id = '<farmer-user-uuid>';
update public.farmers set owner_id = '<farmer-user-uuid>' where id = 'vuon-nha-lan';
```

No privileged account/password is seeded. Ordinary users cannot grant roles through the website or Auth metadata.

## What the database needs

**Already in Git:** three migrations (schema/RLS/atomic stock checkout, Storage policies, email outbox), sample farmers/products, variant inventory and delivery rules. Supabase supplies PostgreSQL, Auth and Storage together; plain PostgreSQL alone does not provide the whole app backend.

**Created on each computer:** Docker volumes holding local data, locally generated API keys, each tester's Auth accounts, role assignments, orders and uploaded images. These are not pushed to GitHub. Restarting Supabase preserves its local volume; a new computer starts with seed data and must recreate test accounts.

**Not included/optional:**

- Real Internet emails: a Resend API key, provider-authorized sender/domain, and signed Supabase Auth hook configuration. See [EMAIL.md](EMAIL.md). The local inbox works without these; actual order email sending needs the provider.
- VNPAY sandbox: sandbox-only merchant code/signing secret and a reachable IPN endpoint. Simulator success buttons are unavailable in connected Supabase mode. Test COD without gateway credentials.
- External production scheduler: not needed for the local `jobs:local` worker; needed later for a hosted deployment.

Do not run `npm run test:db` against this actual Supabase instance. That suite destroys fixture schemas and is only for a separate disposable database named `harvest_test`.

## Separate databases versus a shared database

The setup above gives **each computer its own independent database**. Git syncs code, migrations and seeds; it does not sync accounts, orders, stock or uploads. Never copy Docker volumes or commit environment files to share these.

If both people need to see the **same orders and stock**, use one shared Supabase development project. The project owner applies the three migrations and seed once, configures Auth callback origins for each developer, and supplies the appropriate variables through an authorized private mechanism. Keep service-role keys server-only and restricted to trusted operators; never put them in GitHub, browser code, QR codes or chat. The local setup script deliberately refuses to replace that hosted configuration.

## Stop and update

Stop the app/worker with Ctrl+C. Stop the local Supabase services without resetting data:

```sh
npm exec -- supabase stop
```

For later code updates, preserve any work in the checkout, pull the implementation branch, then rerun `npm run setup:local` to install locked dependencies and apply pending migrations. Never use `db reset` as a routine startup command: it deletes local accounts/orders/uploads metadata.

Official CLI setup: https://supabase.com/docs/guides/local-development/cli/getting-started . Migration reference: https://supabase.com/docs/reference/cli/supabase-migration-up .
