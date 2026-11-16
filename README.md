# Tây Nguyên Harvest

Vietnamese-first agricultural e-commerce class project. Next.js App Router, TypeScript, Tailwind CSS and Supabase PostgreSQL/Auth/Storage. Cream and forest-green storefront, original SVG mountain/leaf/coffee logo, self-hosted Be Vietnam Pro, and 12 products with distinct licensed photographs and two fixed-weight variants each.

**Class demonstration only. Never enable live payments.** Prices, farmers and seasonal stories are fictional. Stock photos are illustrative, not evidence of cultivar, farm, certification, or actual inventory. No organic certification or farmer payout system is claimed.

For a complete manual guide requiring no AI, open [START_HERE.md](START_HERE.md). All 13 photos and the SVG logo are included in the repository and handoff ZIP.

## Run on another computer

Install Git, Node 22.13+ and Docker Desktop, then follow [the copy-and-run handoff guide](docs/OTHER_COMPUTER.md):

```sh
git clone --branch feat/tay-nguyen-harvest https://github.com/Teppouyuri/TayNguyenHarvest.git khuong-test
cd khuong-test
npm run setup:local
npm run dev
```

For a storefront-only simulator without Docker, use `npm run setup:demo` instead. Setup captures local keys privately, applies pending migrations without resetting data, and preserves existing hosted configuration. Run `npm run jobs:local` in another terminal for local expiry/email queue scheduling. Each computer has independent database contents unless you deliberately configure one shared Supabase development project.

## Run locally

Use **Node.js 22.13+** (Node 22 LTS recommended) and npm. The lockfile pins tested dependency versions.

```sh
npm ci
npm run dev
```

Open **http://127.0.0.1:3000**. No credentials are needed for the clearly labeled local simulator. `npm run build` and `npm start` run the production version. Use your Node version manager to select Node 22 before invoking npm; older Node 20.17 cannot build the current Tailwind dependencies.

During implementation, a Node 22 runtime was installed inside ignored `.tools/` because the host's default Node was old. On this workspace, an alternative is:

```sh
./.tools/node_modules/.bin/node node_modules/next/dist/bin/next dev --hostname 127.0.0.1
```

The `.tools/` directory is local setup, not part of the committed app. No system security settings or blocked browser library were modified.

### Credential-free simulator

- Search without accents, filter six categories, sort prices, open products and farmer stories.
- Choose fixed-weight variants, add to a browser-persisted cart, calculate a **server-side** delivery quote, and submit a simulated COD/online order.
- View order history and simulate online success/failure or cancel an unshipped order.
- Read cultivation, harvest, processing, storage and farmer information; open or print the public QR destination.
- Orders and stock are **in memory in one local server process** and may reset on restart. This is not durable PostgreSQL checkout and does not authenticate users. Farmer/admin areas remain protected and unavailable without Supabase.
- The simulator is **not VNPAY**. When Supabase is connected, simulator payment endpoints are disabled.

## Connect Supabase

1. Create a Supabase development project, or use the official Supabase CLI and Docker with the checked-in `supabase/config.toml` (`supabase start`, then `supabase db reset` for a fresh local database). `db reset` destroys local database data; use only for your own disposable development instance.
2. For a new hosted development project, apply `supabase/migrations/202611150001_core.sql`, `202611150002_storage.sql` and `202611150003_email.sql` in order using the SQL editor or your configured CLI migration workflow. Apply `supabase/seed.sql` afterward. Do not run the integration-test fixtures against Supabase.
3. Copy `.env.example` to `.env.local`. Populate the Supabase URL, publishable/anon key and server-only service role key locally. Set `APP_URL` to `http://127.0.0.1:3000`. See [environment guide](docs/ENVIRONMENT.md). Never paste secrets into chat.
4. In Auth settings, set the site URL to your app origin and allow `/auth/callback` plus `/auth/callback?next=reset`. Enable email confirmation. For password-free sender setup, use the signed Auth Send Email Hook with Resend’s API described in [the email guide](docs/EMAIL.md); custom SMTP is not needed. The default hosted sender is restricted to authorized project-team addresses; local CLI uses its mail inbox. Set a password minimum of at least 10 characters. Use the supplied signup/reset UI and email links; passwords stay with Supabase Auth.
5. Storage migrations create public `product-images` and private `draft-images` buckets with 5 MB JPEG/PNG/WebP limits and access policies. Farmer draft uploads remain private until admin approval copies them into the public bucket. Optional upload behavior requires a working Storage service.
6. Restart/rebuild the app with these environment values. Configured connection failures never silently use demo data.

### Trusted role provisioning

Create accounts normally through Supabase Auth. New users always become customers; metadata cannot grant roles. There is no hardcoded admin password. A trusted operator can use the SQL editor after replacing these placeholders with real Auth user UUIDs:

```sql
-- Trusted database operator only; never offer these writes in a client UI.
update public.profiles set role = 'admin' where id = '<admin-auth-user-uuid>';
update public.profiles set role = 'farmer' where id = '<farmer-auth-user-uuid>';
update public.farmers set owner_id = '<farmer-auth-user-uuid>' where id = 'vuon-nha-lan';
```

Use `/nha-vuon/quan-ly` for drafts and private replies. Use `/quan-tri` for approvals, product visibility/name/description, variant pricing, inventory adjustments, orders, cancellation, and fulfillment. Every mutation rechecks authorization at the server and/or guarded database function; RLS also protects direct database access.

Delivery configuration lives in read-only-for-clients `delivery_rules`. Trusted operators can edit fees, zones, limits, perishability and COD eligibility through SQL. Simulator configuration is in `lib/validation.ts`. [Architecture](docs/ARCHITECTURE.md) explains formulas, transactions, locks and state transitions.

## Confirmation email without sender username/password

Account confirmation/resend/password reset and order acceptance emails can use **Resend’s HTTPS API**. No sender mailbox login, SMTP username, Gmail password or app password is stored. Populate `RESEND_API_KEY`, `EMAIL_FROM` and (for Auth) `SUPABASE_AUTH_HOOK_SECRET` locally; keep these server-only. A provider-authorized sender/domain and reachable signed Supabase hook still need configuration.

Order emails use a transactional database outbox, bounded retries and provider idempotency keys. Provider failure never undoes an accepted checkout. The local simulator sends no email. See [email setup and verification limits](docs/EMAIL.md). Actual inbox delivery has not been tested without provider credentials.

## VNPAY sandbox setup

The app contains a **sandbox integration implementation, not a verified merchant connection**. Live payments cannot be selected: the host is fixed to `https://sandbox.vnpayment.vn/paymentv2/vpcpay.html`.

1. Obtain **sandbox-only** merchant credentials. Populate `VNPAY_TMN_CODE` and `VNPAY_HASH_SECRET` locally, plus `APP_URL` and `SUPABASE_SERVICE_ROLE_KEY`. No real gateway credentials belong in this project.
2. Configure the sandbox IPN URL as `<APP_URL>/api/payment/ipn`; the browser return is `<APP_URL>/don-hang`. A remote sandbox cannot call your loopback address; arranging a reachable test URL is a later, explicitly authorized setup step. No tunnel, push or deployment is performed here.
3. Create an online order while signed in, then choose “Mở VNPAY sandbox.” Only a verified IPN can settle an order. The browser redirect never marks it paid.
4. Configure a scheduler to `POST /api/cron/expire` once per minute with `Authorization: Bearer <CRON_SECRET>`. Do not put this secret in the URL. Test expiry and late-success reconciliation before demonstrating the connection.
5. Verify actual merchant field conventions, signatures, amounts, transaction status, retries and late success with the sandbox. Test helpers and PostgreSQL transitions passing do not prove external interoperability.

Late success after stock release is flagged `refund_required`, never automatically fulfilled. Refund/merchant reconciliation is manual in this demo. Payment and fulfillment statuses are separate.

## Checks

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm audit
# Start the app separately, then run the credential-free HTTP flow:
npm run test:http
```

For real PostgreSQL concurrency/RLS checks, create an **isolated disposable** database named `harvest_test`:

```sh
docker run --name harvest-test-db -e POSTGRES_HOST_AUTH_METHOD=trust \
  -e POSTGRES_DB=harvest_test -p 127.0.0.1:55439:5432 -d postgres:16-alpine
TEST_DATABASE_URL=postgresql://postgres@127.0.0.1:55439/harvest_test npm run test:db
```

This container uses local-only trust authentication for disposable test data. The suite refuses another database name and rebuilds the test schemas. It uses real PostgreSQL locks and concurrent connections with minimal Supabase Auth/Storage policy fixtures; it does not test the external Auth, email, PostgREST or Storage HTTP services. Stop the named test container when finished. Never use useful databases or production connection strings for this suite.

See [test results and verification limits](docs/TEST_RESULTS.md), [class demo script](docs/CLASS_DEMO.md), [design decisions](docs/DESIGN.md) and [asset credits](docs/ASSETS.json).

## Project structure

- `app/`: Vietnamese pages, server actions, quote/checkout/order/payment routes.
- `components/`: responsive catalog, cart, account, QR/print and order interfaces.
- `lib/server/`: server-only Supabase clients, authorization and simulator session isolation.
- `lib/demo-engine.ts`: explicitly separate ephemeral simulator.
- `supabase/`: transactional migrations, RLS, Storage policies, seed and local configuration.
- `tests/`: unit/security helpers, HTTP demo flow and actual PostgreSQL integration suite.
- `scripts/`: reproducible seed generation and credited asset downloads.

## Remaining external verification

Supabase Auth confirmation/reset emails, hosted PostgREST/Storage upload and approval flows, real role sessions in the browser, VNPAY sandbox/IPN interoperability, and external scheduled expiry require configuration and end-to-end verification. See the test report for the exact locally run checks. No work is pushed or deployed.
