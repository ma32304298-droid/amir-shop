# Amir Shop — Production Readiness Audit (initial, 2026-12-07)

## Scope and safety
This is an initial read-only audit of the GitHub repository, linked Supabase project, and Vercel project/deployments. No production database writes, migrations, merges, secret changes, or production deployment were performed. This document is not a final security certification.

## Connected services identified
- GitHub repository: `ma32304298-droid/amir-shop`, default branch `main`.
- Supabase project: `Amir Shop`, ref `tzgahaybykspmmieaxpa`, region `eu-north-1`, status `ACTIVE_HEALTHY`.
- Vercel project: `amir-shop`, linked to the repository, team/account slug `amir-86ce`.
- Supabase and Vercel access are currently available through connected tools; do not assume this proves the user has recovered the original account email.

## Repository findings
- The root is a pnpm workspace with multiple artifacts. The original storefront is under `artifacts/amir-shop` and uses React/Vite/TypeScript/Supabase; separate API-server and mockup artifacts also exist.
- CI workflow `.github/workflows/ci.yml` installs frozen pnpm dependencies and runs the workspace build/typecheck. This workflow definition alone does not prove a current green CI run.
- Open PR #30 proposes a Nexa-derived rebuild. It is a large replacement/restructure and must be reviewed carefully; a Vercel preview showing READY is not proof of checkout correctness, backend security, or production suitability.
- Current code includes customer/account/order routes and admin pages for dashboard, games, packages, orders, and payments. Feature presence in files is not end-to-end validation.

## Supabase schema and findings
- Project is healthy and the observed public tables have RLS enabled.
- Core tables include games, packages, profiles, orders, payment_methods, payment_proofs, payment_accounts, app_settings, order_status_history, and notification/order-history-related tables.
- Currency conversion setting defaults to USD-to-MRU rate 50. Orders store MRU totals and payment-proof review state.
- Recorded migrations include function/search-path hardening, RLS hardening, profile privilege escalation fix, first-admin bootstrap, server-side order price snapshot, private payment proofs/method validation, status synchronization, admin helper/RLS performance, order history/notifications, and owner-email bootstrap.
- Supabase issue scanner currently reports 10 instances of multiple permissive RLS policies for same role/action across several storefront/admin tables. These are performance warnings and require policy consolidation/review; they are not by themselves proof of data exposure. Inspect full policy logic and test authorization before changing.
- Do not change live policies or schema until a migration is prepared, reviewed, and tested against a safe staging/backup plan.

## External open-source reference evaluation
- The Merchant Engine documents a broader commerce architecture: idempotent order creation, race-safe inventory, payment webhook deduplication, admin RBAC/audit logs, Arabic/RTL and multi-locale support, manual transfer/COD, Stripe, and install/go-live checks. Use as a design/reference source, not a blind transplant.
- OpenVend documents digital product delivery with stock reservation locks, signed and amount/currency-checked payment webhooks, idempotent order finalization, gated file delivery, and layered fraud controls. It does not natively cover Mauritanian Bankily/Masrivi/Sedad workflows or game top-up provider fulfillment.
- Adapt patterns with license attribution and preserve Amir Shop's own schema/product rules. Never claim automated game fulfillment without a genuine supplier/API integration.

## Priority validation backlog
1. Inspect and test all RLS policies, admin bootstrap/owner role and user/profile privilege boundaries.
2. Validate server-side price calculation/snapshots, order creation, duplicate submissions/idempotency, payment-proof storage privacy, payment review/status transitions and audit history.
3. Review all admin mutations and ensure server/database authorization, not UI-only route guards.
4. Verify storage buckets, upload MIME/size restrictions, public/private access and signed URLs.
5. Validate localization/RTL, currency rounding, product catalog data, customer account/order ownership and mobile layout.
6. Add/confirm unit, integration, RLS authorization, payment state-machine and browser E2E tests; add dependency/security scanning and CI gates.
7. Check Vercel env var names/configuration without exposing values, live/preview routing, deployment logs and runtime errors.
8. Decide on final architecture only after comparing the current app, PR #30, Merchant Engine and OpenVend against the actual requirements.

## Status
Initial inventory complete. Full source review, threat modeling, automated tests, preview functional QA, and any proposed production changes remain pending. No guarantee of zero defects is possible; readiness must be based on documented evidence and repeatable tests.
