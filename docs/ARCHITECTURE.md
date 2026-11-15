# Checkout, authorization, and state transitions

## Two explicitly separate modes

Without Supabase configuration, the app runs a local **simulator** with anonymous random HttpOnly session cookies and an in-process `DemoEngine`. Cart contents persist in the browser; simulator orders and stock do not survive a server restart. This mode is for a single-process local presentation only, not durable or multi-worker commerce. It cannot authenticate users or grant farmer/admin access. Simulator payment buttons do not contact VNPAY.

With Supabase configured, product reads use PostgreSQL; Auth is required for checkout, order history, inquiries, and privileged workflows. Failures never switch silently to demo. PostgreSQL functions, rather than the simulator engine, enforce connected stock invariants. Auth email delivery and external gateway traffic require actual local configuration and have not been end-to-end verified without credentials.

## Atomic checkout

1. Validate request shape, unique variants, integer quantities, customer fields, payment and delivery method.
2. Acquire a transaction-scoped advisory lock on buyer + idempotency key. A matching prior payload returns the same order; different input with the same key is rejected. The buyer cannot retrieve another buyer's request this way.
3. Lock all requested variant rows with `FOR UPDATE`, sorted by ID. Prices, weights, perishability, and available quantities come from the database.
4. Collect every insufficient-stock line. Return exact requested/available quantities before creating an order or changing any stock. Invalid delivery rules raise an exception and the transaction rolls back.
5. Lock the selected delivery configuration for a consistent fee calculation; enforce zones, maximum weight, perishable eligibility and COD eligibility.
6. Insert the order, immutable line snapshots, and unique stock movements in the same transaction. Deduct available stock. COD consumes immediately; online orders increment reserved stock for 15 minutes.

A cart is browser intent only. It has no reservation. The first transaction that acquires the stock locks and commits successfully wins. Every other checkout rechecks availability after the lock. The browser keeps its cart when checkout is rejected. Cart estimates are not authoritative.

## Delivery configuration

`delivery_rules` stores base fee, additional fee per kg after the first rounded kg, maximum grams, allowed zones, perishable acceptance, and COD eligibility. Trusted operators can change it in SQL; it is client read-only. Simulator equivalents are in `lib/validation.ts`.

| Method   | Demo fee                    | Limit | Zones                                      | Perishables | COD |
| -------- | --------------------------- | ----- | ------------------------------------------ | ----------- | --- |
| Pickup   | 0                           | 50 kg | All (customer travels to BMT pickup point) | Yes         | Yes |
| Standard | 25,000 + 3,000 per extra kg | 20 kg | BMT, Đắk Lắk, nationwide                   | No          | Yes |
| Express  | 20,000 + 2,000 per extra kg | 10 kg | BMT only                                   | Yes         | No  |

Fees are classroom examples, not carrier quotes. The checkout form explains restrictions; PostgreSQL validates them independently.

## Payment and allocation

| Trigger                                           | Payment         | Allocation         | Fulfillment |
| ------------------------------------------------- | --------------- | ------------------ | ----------- |
| COD accepted                                      | unpaid          | consumed           | new         |
| Online accepted                                   | pending         | reserved           | new         |
| Verified success before expiry                    | paid            | consumed           | new         |
| Verified failure                                  | failed          | released           | cancelled   |
| Reservation expiry                                | expired         | released           | cancelled   |
| Late verified success after release/expiry/cancel | refund_required | released/restocked | cancelled   |
| Cancel unpaid reserved order                      | failed          | released           | cancelled   |
| Cancel unshipped COD                              | unpaid          | restocked          | cancelled   |
| Cancel unshipped paid order                       | refund_required | restocked          | cancelled   |
| Completed COD delivery                            | paid            | consumed           | completed   |

Callbacks, cancellation, and expiry lock the order first, then variants in sorted order. Unique payment event IDs and per-order/per-variant movement kinds prevent duplicate effects. Terminal paid or refund-required states cannot regress on a later failure. A failure followed by a later verified success becomes reconciliation-required; released stock is never silently reacquired. Refunds are manual sandbox reconciliation, not an implemented payout/refund API.

Fulfillment progresses `new → packing → shipped → completed` only through an admin function and only for consumed allocations. Buyers/admins can cancel only before shipment. Arbitrary state jumps and shipping pending online payments are rejected. Cancelled orders cannot be restocked twice.

Expiry runs via `POST /api/cron/expire` with the configured bearer secret. Configure a scheduler to call it every minute. `SKIP LOCKED` lets parallel jobs skip orders already transitioning. Checkout does not depend on prompt expiry for correctness: a callback still checks the timestamp and releases expired stock. Delayed expiry temporarily reduces availability; it never oversells.

## VNPAY sandbox boundary

The payment host is fixed to `sandbox.vnpayment.vn`. Server code signs sorted URL-encoded parameters with HMAC-SHA512. The IPN handler rejects duplicate query parameters, bad signatures, merchant/amount/currency mismatches, invalid transaction IDs and unknown orders. Timing-safe signature comparison is used. An order owner can request a payment link only during a valid reservation.

Only signed IPN processing uses the service-role settlement RPC. Browser returns to `/don-hang` only read state; redirects cannot mark a payment successful. Real IPN delivery, merchant-specific field conventions, and sandbox settlement remain credential-dependent and must be validated with the merchant sandbox before claiming functioning gateway integration. No live payment host or mode exists.

## Authorization

Auth user creation inserts a `customer` profile, ignoring user-supplied metadata. Clients have no INSERT/UPDATE/DELETE grants on profiles, stock, products, orders, or payments. Roles can only be provisioned through a trusted database operator. RLS restricts order and line reads to their buyer/admin; inquiry reads to buyer, owning farmer, and admin. Draft submission requires a farmer role and assigned farmer ownership. Admin functions recheck database role, not client state.

Public educational pages and QR codes contain public product paths only. Storage public images are readable but admin-write-only. Draft uploads are private and farmer-folder scoped; their RLS is tested against PostgreSQL policy fixtures. External Storage service behavior still needs a configured Supabase project.

## Test boundary

The database integration suite uses real PostgreSQL 16, separate sessions and real row/advisory locks. It supplies minimal auth and storage schema fixtures to exercise the checked-in SQL without actual Supabase credentials. It verifies database grants, RLS, transactions and concurrency; it does not verify GoTrue/Auth email, PostgREST transport, Storage HTTP behavior or VNPAY network interoperability. Those require the remaining integration checks in the README.
