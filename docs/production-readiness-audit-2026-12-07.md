# Amir Shop — Production Readiness Audit (initial, 2026-12-07)

## Scope and safety
Read-only inventory and source review of GitHub, linked Supabase and Vercel. No live DB writes, migrations, merges, secret changes or production deployment. This is not a final security certification.

## Connected services
- GitHub: public repository `ma32304298-droid/amir-shop`, default branch `main`.
- Supabase: `Amir Shop`, ref `tzgahaybykspmmieaxpa`, `eu-north-1`, `ACTIVE_HEALTHY`.
- Vercel: project `amir-shop`, linked to the repository, team slug `amir-86ce`.
- Tool access is available; it does not establish that the user recovered the original Supabase account email.

## Current main branch
- pnpm workspace; legacy customer storefront at `artifacts/amir-shop` uses React/Vite/TypeScript/Supabase. API-server and mockup artifacts also exist.
- CI `.github/workflows/ci.yml` installs frozen pnpm dependencies and runs workspace build/typecheck. Workflow config is not evidence of every recent run.
- Existing storefront includes account, order, game/package and admin pages. Code presence is not E2E validation.
- Supabase core tables include games, packages, profiles, orders, payment_methods, payment_proofs, payment_accounts, app_settings, order_status_history and notification tables; observed public tables have RLS enabled.
- Database includes triggers that recompute order price from an active package on insert, lock product/price snapshot on update, bind proof amount to the order, validate active payment methods/accounts and synchronize reviewed proof state with order status. These server-side safeguards are positive; still test them against malicious requests.
- Owner bootstrap currently uses a verified-email-only private function, and disables setup once admin exists. Frontend/admin bootstrap route compatibility must be checked against the live no-argument function.
- Supabase issue scanner reports 10 duplicate permissive-policy warnings across tables. The live policies show intended owner/admin restrictions and active storefront reads, but policy consolidation and role-based integration tests remain due. The warnings alone do not prove data exposure.

## PR #30 rebuild branch — important blockers
- The rebuild uses a Next.js app with custom HMAC session authentication, environment-stored admin/developer credentials, role capability checks, Zod validation, and unit tests. GitHub Actions run for PR #30 at commit `409fb7d003f5d6f53ae6e1ab2786a7587601c7ee` reported success; this proves that CI job passed at that commit, not production behavior or security.
- Its storefront checkout is currently an order record + WhatsApp handoff; it does not implement a confirmed payment gateway/manual payment-proof workflow equivalent to the current Supabase storefront, nor guaranteed automated fulfillment. Do not describe it as a full payment-enabled digital marketplace yet.
- **Currency/catalog mismatch:** domain types and product schema/catalog use integer IDR, and product data is priced in IDR; `data/store/settings.json` sets MRU and locale ar. `verifyCatalogOrder` filters products by exact match to store currency. This means current seeded IDR products are excluded when store currency is MRU and checkout fails closed. It needs a proper MRU-native price model/conversion and validation; never convert the published IDR price as if it were the user-approved price.
- **Privacy blocker:** repository is public. The rebuild's GitHub persistence adapter commits runtime feature JSON (including `data/store/orders.json`, chat, reports, push subscriptions, bot state, analytics and other feature files) back to the configured branch. Orders include customer name, purchased items, totals and timestamps. If configured to write production customer/order/chat data to this public repository, those records and commit history can be publicly readable. Do not enable public-repo write-through for personal/customer data. Use a private database/private repository with strict access, data minimization, retention and export/deletion controls before launch.
- Rate limiters are in-memory/per-instance, so serverless scale-out/cold starts can weaken them; use shared atomic limits (Redis/DB) for critical abuse defenses.
- Admin/developer passwords are environment credentials; plan strong password storage/rotation, MFA or external identity provider, account recovery, and session revocation/rotation before a high-assurance launch.
- Current settings/catalog model is tailored to IDR/Indonesian locale despite some MRU/Arabic defaults; currency and locale need one consistent domain model throughout UI, catalog, promo rounding, checkout and admin.
- Rebuild contains many additional games/products in its seed; validate allowed catalog against owner scope (PUBG Mobile, Free Fire, eFootball, FC Mobile) and remove unsupported games/services and unverified prices before public sale.

## Open-source references
- The Merchant Engine documents a commerce architecture with idempotent order creation, race-safe inventory, webhook deduplication, RBAC/audit log, Arabic/RTL multi-locale, manual transfer/COD, Stripe and go-live checks. Use as a reference, not a blind transplant.
- OpenVend documents digital delivery, stock reservation locks, signed and amount/currency-checked webhooks, idempotent finalization, gated file delivery and layered fraud controls. It does not natively provide Mauritanian Bankily/Masrivi/Sedad or game-top-up supplier fulfillment.
- Adapt with license attribution. Never claim automated game fulfillment without a genuine supplier/API.

## Priorities before production
1. Choose one coherent architecture; preserve current Supabase implementation and live data while evaluating PR #30.
2. Resolve public-repository customer-data persistence before any production write-through.
3. Build MRU-native catalog/pricing and conversion policy (USD package entry at 1 USD = 50 MRU, round up where fractional) and ensure every server path uses the same canonical price.
4. Implement reliable payment method setup, proof upload private storage, admin review, idempotent payment/order state transitions, reconciliation and audit trail; never mark paid from client input.
5. Add true provider/payment integration only where supported; otherwise present a transparent manual transfer flow. Game top-up fulfillment needs supplier API or explicit admin processing.
6. Test RLS/admin bootstrap, server-side pricing, request tampering, replay/idempotency, payment proofs, file MIME/size/access, order ownership, admin actions, CSRF, rate limits, and session invalidation.
7. Add unit, integration, browser E2E, RLS authorization, payment state-machine tests, dependency/security scanning and CI gates.
8. Validate Arabic RTL/English/French, mobile UX, accessibility, catalog scope, Vercel env config (values must never be exposed), deployment logs and real preview flows.
9. Consolidate duplicate RLS policies only via reviewed migration and safe test/backup process.

## Status
Initial inventory and focused source review complete. Full threat model, comprehensive automated tests, browser functional QA and production readiness are still pending. No guarantee of zero defects is possible; readiness requires evidence and repeatable tests.


## Live Supabase launch-readiness snapshot (read-only, 2026-12-07)
- `auth.users`: 0 rows; `profiles`: 0 rows. The owner account must still register and verify email before one-time first-admin bootstrap can complete.
- `payment_accounts`: 0 rows. The four payment-method records exist and are active, but no real receiving destinations are configured; checkout correctly has no usable method until admin adds them.
- `packages`: one placeholder row, inactive, with USD source price 0.00. There are no approved active package prices ready for sale. Do not activate or present it as a real offer.
- `games`: PUBG Mobile, Free Fire, eFootball and EA FC Mobile active; FC Mobile alias inactive. New rebuild adds a database guard to preserve the approved game scope.
- Live `orders` has two overlapping status CHECK constraints with inconsistent sets: one includes `rejected`, one omits it. The new migration `20261206130000_normalize_order_status_constraints.sql` removes both and recreates one consistent status constraint including `rejected`.
- Live authenticated profile update privileges are correctly column-restricted to `display_name` and `phone`; the new migration `20261206140000_profile_column_privileges.sql` carries this hardening into a reproducible migration chain.
- A new baseline migration `20261130190000_core_schema.sql` now defines the existing core schema, signup profile trigger, notification table, private proof storage and safe seed names for a clean local database. The isolated Supabase migration CI is being rerun after this addition; it has not yet passed.
