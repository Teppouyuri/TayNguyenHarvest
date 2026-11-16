# Tây Nguyên Harvest — Class Project Plan

## Objective and scope

Build a polished Vietnamese-first agricultural e-commerce demo using Next.js App Router, TypeScript, Tailwind CSS, and Supabase PostgreSQL, Auth, and Storage. The repository is https://github.com/Teppouyuri/TayNguyenHarvest.

This is a class demonstration with fictional farmers and illustrative stock photography, centrally operated checkout, COD, and sandbox-only online payments. No live payments or farmer payouts are in scope. Do not present mocked behavior or unverified integrations as working integrations.

## Repository workflow

- Read this plan and all applicable `AGENTS.md` files before implementation.
- Inspect existing files and Git status; preserve unrelated work. Report a missing plan before implementation.
- Create an implementation branch before building the app.
- Verify supported package versions and compatibility against official documentation; record the versions and sources used.
- Use relevant installed frontend, UI, design, and testing skills when available.
- Work through the phases below, update this checklist, and continue all locally achievable work without repeatedly requesting confirmation.
- Continue independent work when credentials are unavailable; explicitly identify credential-dependent and unverified behavior.
- Make logical local commits after checking staged changes for secrets.
- Do not push or deploy.

## Visual and interaction direction

- Brand: **Tây Nguyên Harvest**. Vietnamese is the primary interface language.
- Palette: warm cream, forest green, and earthy brown accents.
- Premium product photography, clear typography, spacious layouts, and excellent mobile usability.
- Use self-hosted Be Vietnam Pro throughout the entire webpage (user-requested refinement).
- Use a distinct licensed photograph for every product (user-requested refinement).
- Create an original SVG logo inspired by Tây Nguyên mountains, leaves, and coffee.
- Use subtle, accessible, original animations with `prefers-reduced-motion` support.
- Review https://plusmoments.vn/ and https://congnguyen.com.vn/ for inspiration without copying branding or assets.
- Review https://github.com/yihui-dev/awesome-opus5-5-videos for animation ideas. Check reuse terms before incorporating any external material; implement original animations.
- Provide accessible labels, keyboard interactions, visible focus, readable contrast, and useful loading, empty, success, and error states.

## Functional requirements

### Catalog and shopping

- Seed 10–12 products covering avocado, durian, banana, coffee, vegetables, and black pepper.
- Model fixed-weight product variants with VND prices and variant-level inventory.
- Provide search, category filters, product details, a responsive cart, and customer order history.
- Preserve losing buyers' carts when checkout fails; report precise item-level availability.

### Identity, roles, and authorization

- Use Supabase Auth for secure login, password handling, and password reset.
- Support customer, farmer, and admin roles.
- Enforce authorization on the server and database row-level security (RLS), not only in the interface.
- Users must never be able to assign themselves farmer or admin privileges, including through profile updates, auth metadata, APIs, or database functions.
- Document the trusted role-provisioning process without hardcoding an admin password.
- Apply suitable Storage access policies for public approved images and protected uploads.

### Traceability and farmers

- Generate product QR codes linking only to public educational pages.
- Include cultivation, harvesting, processing, storage, and farmer information.
- Provide a same-device clickable destination link and a printable QR version.
- Include farmer profiles and farmer product drafts requiring admin approval before publication.
- Provide private, product-linked buyer/farmer inquiries, visible only to authorized participants and explicitly authorized administrators.
- Clearly label fictional farmers and illustrative content. Do not invent organic certifications.

### Delivery and checkout

- Support pickup, standard delivery, and local express.
- Make demo fees, service zones, weight limits, perishable restrictions, and COD eligibility configurable.
- Calculate and validate all fees, prices, eligibility, and totals on the server using trusted data.
- Keep checkout centrally operated; do not implement farmer payouts.
- Support COD and VNPAY sandbox checkout; never enable live payments.
- Clearly distinguish a local payment simulator from a functioning, verified VNPAY sandbox integration.
- Keep payment status separate from fulfillment status throughout storage, APIs, and UI.

### Protected operations

- Provide admin product, inventory, order, and fulfillment management.
- Enforce admin access on every relevant server operation and database entry point.
- Require approval for farmer drafts and protect privileged fields against direct client modification.

## Inventory and payment invariants

1. Adding to a cart never reserves stock. Multiple buyers may add the same last item.
2. The first checkout accepted atomically by PostgreSQL receives stock priority.
3. COD allocates stock on order acceptance.
4. Online checkout temporarily reserves stock, then consumes or releases it according to verified payment status and reservation expiry.
5. Allocation failure rolls back the entire checkout; no partial order, allocation, or stock movement may remain.
6. Losing buyers retain their carts and receive item-level requested/available quantity messages.
7. Duplicate checkout submissions must resolve idempotently without creating duplicate orders or allocations. Validate ownership and request identity.
8. Duplicate payment callbacks must not consume, release, or restock inventory twice.
9. Expiry and payment processing must serialize safely. Define and test a deterministic policy for late payment success; do not silently fulfill released stock or oversell. Surface cases requiring reconciliation.
10. Cancellation and restocking must be authorized and idempotent; consumed or reserved stock must be handled according to its state.
11. Use database transactions and concurrency controls, with auditable stock movements and appropriate uniqueness constraints, to enforce these rules.
12. Never treat a browser redirect or an unverified payment notification as proof of payment. Validate gateway signatures and relevant order, amount, currency, and transaction fields on the server.

Document the order, payment, reservation, and fulfillment state transitions and their permitted actors. Test actual database concurrency when a local or configured Supabase database is available; distinguish database tests from simulations.

## Secrets and configuration

- Create `.env.example` with blank placeholders and clear setup instructions.
- Ignore actual environment files and credentials, while allowing the example file to be tracked.
- Never print, commit, expose in client bundles, or include secrets in QR codes.
- Keep privileged Supabase credentials and VNPAY signing keys server-only.
- Use Supabase Auth for passwords; never hardcode an admin password.
- Never ask for secrets in chat. Tell the user which local environment variables to populate.
- Document public versus server-only configuration, callback URLs, password-reset URLs, and sandbox restrictions.
- Make demo and integration modes explicit. Record which checks cannot run without credentials or external services.

## Images and licensing

- Source high-resolution product photos from appropriately licensed sources.
- Record source URLs, creator credits, license information, and any attribution or reuse conditions for every external asset used.
- Do not assume a reference site's assets are reusable.
- Optimize responsive image delivery, dimensions, formats, and loading behavior.
- Label illustrative stock images and fictional farmer identities appropriately.
- Create original branding and animations; retain an asset/license record in the repository.

## Implementation phases and progress

### Phase 0 — Repository and plan

- [x] Inspect initial workspace: no application files, project plan, or repository `AGENTS.md` were present.
- [x] Report the missing plan before implementation.
- [x] Add the user's project requirements to this plan.
- [x] Recheck applicable instructions and existing work before implementation.
- [x] Create the implementation branch.

### Phase 1 — Technical and design foundation

- [x] Read relevant installed skills.
- [x] Verify framework, library, and runtime compatibility using official documentation; record sources.
- [ ] Complete review of the two design reference sites (both inaccessible through web tools). Animation repository README/MIT license reviewed; no external animation assets copied.
- [x] Scaffold Next.js App Router, TypeScript, and Tailwind CSS.
- [x] Establish design tokens, Vietnamese typography, responsive navigation, original logo, and reduced-motion behavior.
- [x] Add `.env.example`, ignore rules, setup notes, and explicit demo/integration configuration.

### Phase 2 — Data, security, and inventory core

- [x] Create Supabase migrations for profiles/roles, farmers, products, variants, drafts, inquiries, orders, payments, reservations, delivery configuration, and stock movements.
- [x] Implement RLS, Storage policies, server-side access checks, and protected role provisioning.
- [x] Implement transactional checkout, idempotency, allocation, reservation expiry, verified payment transitions, cancellation, and restocking.
- [x] Add 10–12 seeded products and fixed-weight variants, fictional farmers, and educational content.
- [x] Add licensed image assets and an attribution/license register.
- [x] Document state transitions and delivery rules.

### Phase 3 — Customer experience

- [x] Build polished catalog, search, category filters, and product details.
- [x] Build responsive cart and item-level stock-conflict feedback.
- [x] Add Auth login, password reset, and protected order history.
- [x] Build server-priced pickup, delivery, and local-express checkout.
- [x] Add COD and an explicitly labeled payment simulator.
- [x] Implement VNPAY sandbox signing/callback verification and integration configuration without enabling live payments.
- [x] Build public farmer/educational pages, clickable QR destinations, and printable QR views.

### Phase 4 — Farmer and admin experience

- [x] Add authorized farmer profiles, draft submission, and private product inquiries.
- [x] Add protected admin draft approval and product management.
- [x] Add protected inventory, order, and fulfillment management.
- [x] Verify direct API/database attempts cannot bypass authorization.

### Phase 5 — Verification and polish

- [x] Run type checks, lint, and production build.
- [x] Run access-control checks for anonymous, customer, farmer, and admin roles, including self-promotion attempts.
- [x] Test delivery fees, zones, weights, perishable restrictions, and COD eligibility on the server.
- [x] Test payment signatures, duplicate submissions/callbacks, invalid amounts, expiry/payment races, late success, cancellation, and restocking.
- [x] Run inventory concurrency checks for competing buyers, all-or-nothing multi-item allocation, and no duplicate movements or overselling.
- [x] Inspect desktop UI through native Chrome accessibility/screenshot; improve supporting type sizes.
- [ ] Complete final mobile viewport and final font/print/keyboard/reduced-motion browser review. Preferred browser tooling was blocked by macOS; native review was interrupted by concurrent browser use. No protection was bypassed.
- [ ] Check keyboard use, contrast, reduced motion, image loading, and empty/error states.
- [x] Check staged files for secrets before logical local commits.
- [x] Record exact test outcomes, skipped checks, and credential-dependent limitations without overstating coverage.

### Phase 6 — Class delivery

- [x] Deliver a working local app, database migrations, and seed data.
- [x] Complete README with setup, environment-variable guide, database initialization, Auth/Storage configuration, and local run commands.
- [x] Document demo mode, simulator behavior, sandbox integration status, and remaining credential-dependent steps.
- [x] Deliver test results and a short class presentation/demo script.
- [x] Document how to run the project and remaining setup in README/environment/email guides; no push or deployment.

## Acceptance criteria

- A new developer can follow the README to install supported dependencies, configure local variables, initialize the database, and run the app.
- The Vietnamese-first storefront is polished on mobile and desktop and contains all six requested categories and 10–12 products.
- Search, filtering, detail pages, cart, QR education pages, and the explicitly documented demo flow work locally.
- Connected Auth, role protection, private inquiries, approval workflows, and admin operations are enforced by server authorization and RLS, with verification status recorded.
- Checkout derives prices and delivery charges server-side and preserves carts after stock conflicts.
- Atomic database allocation prevents overselling and duplicate stock movements under the required race, retry, expiry, cancellation, and callback cases.
- Payment and fulfillment statuses remain separate. Live payments are disabled; simulator and sandbox behaviors are clearly identified.
- Secrets remain outside tracked files and client bundles; asset sources and licenses are documented.
- Type, lint, build, security, payment, and concurrency results are recorded, with unrun external integrations clearly marked.
- Deliverables include migrations, seeds, setup documentation, environment-variable instructions, test results, and a brief class demo script. All work stays local until separately authorized.

## Confirmation email refinement

- [x] Implement signup confirmation/resend and recovery email via Supabase Auth, with optional signed Send Email Hook using the Resend HTTPS API.
- [x] Implement order confirmation using a transactional private outbox, stable provider idempotency keys, leases, bounded retries and manual reconciliation after the deduplication window.
- [x] Use server-only API keys; require no sender mailbox username/password or SMTP credentials.
- [x] Add Vietnamese HTML/text templates, escaping, local fixture tests and setup documentation.
- [ ] Configure provider-authorized sender/domain, local keys, signed Auth hook and scheduler; verify actual inbox delivery. No real email was sent during implementation.

## Implementation handoff status

The local simulator app, migration/seed files, protected connected-mode workflows, QR pages, distinct product images, Be Vietnam Pro typography, setup guide, test report and class script are implemented. Type/lint/build, unit checks, real PostgreSQL concurrency/RLS checks and the local HTTP checkout flow passed. See `docs/TEST_RESULTS.md` for exact results and limits.

Supabase Auth email/confirmation/reset, PostgREST and Storage HTTP flows, privileged browser sessions, VNPAY sandbox interoperability and external expiry scheduling remain credential-dependent and are not claimed verified. The simulator is ephemeral and is not the gateway or durable PostgreSQL integration. Final mobile/accessibility/print review is still open. All work remains local; no push or deployment.

## Authorized GitHub and collaborator handoff

The user subsequently authorized pushing the implementation branch. Added portable `setup:demo` / `setup:local` scripts, local scheduled-job worker, pinned Supabase CLI and a collaborator/database guide. GitHub receives code, migrations and seed only; environment files, local credentials, logs and database contents remain excluded. Each local setup has independent Auth users, inventory and orders unless a shared Supabase development project is separately configured.
