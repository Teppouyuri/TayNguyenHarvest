# Test results — local implementation

Execution environment: macOS arm64, project-local Node 22.23.5, Next.js 16.4.6, PostgreSQL 16 in an isolated Docker container. No Supabase or VNPAY credentials were used.

| Check                  | Result / boundary                                                                                                                                                                                                                                                                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| TypeScript             | Passed `tsc --noEmit`.                                                                                                                                                                                                                                                                                                                           |
| ESLint                 | Passed with zero warnings/errors.                                                                                                                                                                                                                                                                                                                |
| Production build       | Passed Next.js webpack production build with all application routes.                                                                                                                                                                                                                                                                             |
| Unit/helper tests      | 13 passed (6 core + 5 email + 2 setup): delivery restrictions/fees, input validation, simulator conflicts/retries/ownership/expiry/cancellation, sandbox signature sorting/encoding/tamper rejection, HTML escaping, API idempotency, provider failure classification and signed Auth hook verification. Simulator tests are not database tests. |
| PostgreSQL integration | 12 scenarios passed (13 TAP tests including parent): real parallel buyers, rollback, retry idempotency, RLS/privilege checks, drafts, Storage policies, duplicate callbacks, cancellation/restocking, failed/late payments, expiry/payment race, fulfillment and durable email queue worker/authorization behavior.                              |
| HTTP integration       | Passed 1 end-to-end local HTTP test after the final rebuild. Covers local catalog/detail/QR pages, public protection prompts, quote and online simulator order, idempotent submission, owner isolation, cancellation, foreign-origin rejection, cron authentication and disabled gateway.                                                        |
| Dependency audit       | Final `npm audit --json` reports 0 vulnerabilities, after scoped lint dependency patch.                                                                                                                                                                                                                                                          |
| Photography            | 12 separate catalog image files verified by SHA-256; source/creator/license entries in ASSETS.json.                                                                                                                                                                                                                                              |
| Secrets                | No actual environment or credential files created in tracked app source; final staged-file scan performed before commits. Blank `.env.example` only.                                                                                                                                                                                             |

## Database scenario details

- 12 independent concurrent checkout requests for the same last gói: exactly **1 accepted**, **11 item-level conflicts**, available stock **0**, one allocation movement.
- Multi-item stock failure changes no stock and creates no order/movement. Ineligible delivery likewise leaves no allocation.
- 8 concurrent submissions using one buyer/idempotency key produce one order and one allocation. A changed payload with the same key is rejected.
- Caller metadata `role=admin` still creates a customer. Direct profile/stock writes, non-admin management, anonymous checkout and client payment/expiry/internal helper execution are denied.
- Buyers cannot read another buyer's orders/lines/inquiries or cancel them. Owning farmers can read and answer their product inquiries; unrelated buyers cannot reply.
- Only an assigned farmer can submit a draft; only admin can approve. Approved variants start at zero stock. Hidden products do not appear to anonymous readers.
- Private Storage object policies isolate farmer folders and deny customer public-image writes. This exercises actual PostgreSQL RLS with fixture schemas, not the external Storage API.
- 8 duplicate success callbacks consume a reservation once; wrong amounts are rejected; repeated cancellation restocks exactly once; conflicting reuse of a callback ID is rejected.
- Payment failure releases once. Later success becomes `refund_required`; no stock is reclaimed.
- Expiry and verified success run concurrently. Expired stock releases once and late success is reconciliation-required; a valid unexpired success safely consumes.
- Admin fulfillment transitions are ordered. Reserved/unpaid-online orders cannot ship; shipped/completed orders cannot be cancelled through the buyer path; COD marks paid only on completion.

## UI and accessibility verification boundary

A desktop Chrome accessibility inspection and screenshot confirmed the storefront's navigation, product grid, images and Vietnamese content. The preferred browser plugin was blocked by macOS native-library protection. It was not retried or overridden. A separate normal Chrome accessibility connection was used for the limited desktop review, without changing security settings. Continued native browser inspection was interrupted by concurrent user activity; **final mobile viewport, final font rendering, print preview, reduced-motion behavior and complete keyboard interaction are not browser-verified**. Responsive CSS, semantic form labels, focus styles, reduced-motion rules and print styles are implemented; these remain manual review items.

## Fixes found during checks

- Qualified an ambiguous `payload` reference in PostgreSQL admin draft approval; reran the database suite successfully.
- Fixed an invalid SSR client object delimiter and the order-fetch effect flagged by TypeScript/lint.
- Built with supported Node 22 rather than the host's incompatible Node 20.17.
- Patched a moderate lint-only transitive minimatch advisory; audit returned zero vulnerabilities.
- Removed the global loading boundary so missing product pages can return an actual 404 before streaming.
- The HTTP test caught a mismatch between Next's internal request URL and browser-visible origin. The origin guard now compares the configured APP_URL (or incoming Host for local mode) while still rejecting cross-origin mutations. Final HTTP results below verify this path.

## Not verified externally

Supabase Auth signup/email confirmation/password reset, actual PostgREST sessions, Storage HTTP upload and approval copying, real farmer/admin browser sessions, VNPAY sandbox request/IPN interoperability, and externally scheduled expiry. Local Supabase CLI configuration is provided but the full stack was not started. PostgreSQL fixtures prove database behavior, not those services. VNPAY official documentation retrieval timed out; signing helpers alone do not prove merchant compatibility.

## Email verification addition

Five email unit tests pass with a fake HTTP transport; no real messages are sent. A real PostgreSQL outbox scenario passes: one frozen confirmation per idempotent order, recipient-address privacy, service-only concurrent worker claims, lease-token acknowledgment, stable retry payloads, and manual review beyond provider deduplication retention. External Resend acceptance/inbox delivery and real Supabase Auth-hook interoperability remain unverified. No SMTP sender username/password is used. See EMAIL.md.

## Portable handoff addition

- Added two setup-helper tests for preserving existing secrets/settings, refusing hosted configuration changes, requiring complete local status keys, rejecting duplicate environment definitions and updating quoted dotenv values.
- Pinned Supabase CLI 3.1.0; checked version/help and corrected the retired `[inbucket]` section to `[local_smtp]`. CLI config parsing succeeds up to the expected missing local-container check. Full local Supabase service startup remains unverified here.
- Development startup now explicitly uses Webpack, matching the successful server restart and production builds.
- A Windows computer is not available for native Windows verification; scripts use Node built-ins and fixed npm commands for portability.

- Clean temporary-copy `setup:demo` completed successfully: locked dependencies installed, audit returned zero vulnerabilities, and a private demo `.env.local` was created without touching the running app.
