# Amir Shop — verified status snapshot (2026-12-03)

This file records a live repository/database review. It does not replace `main` or merge any pull request.

## GitHub

- Repository: `ma32304298-droid/amir-shop` (public; connected GitHub permission reports admin/push access).
- Default branch: `main`, head `ada2fbec26464251b6d98fe0fedb6f17169709bb` (`Document one-day expiration for bootstrap token`, 2026-11-30).
- Current development candidate: `feature/verified-owner-bootstrap`, head `dda16cae26b59539be86ed62177e99e08aea87f9` (`Record verified owner bootstrap migration`, 2026-12-01).
- Candidate is 139 commits ahead of `main`, 0 behind. Do not merge wholesale without reviewing the stacked PR chain.
- Branches present: `main`, `agent/amir-shop-security-and-repair`, `feature/catalog-pricing-and-products`, `feature/admin-customer-workspace`, `feature/admin-workspace-rebased`, `feature/supabase-operations-layer`, `feature/verified-owner-bootstrap`.
- PR #1 is merged into `main`. PR #2 is open against `main`; PR #4 is open against PR #2's catalog branch; PR #5 is open against PR #4's rebased admin branch; PR #6 is open against PR #5's Supabase operations branch. PR #3 is closed as superseded. PRs #2, #4, #5 and #6 are not merged.
- Latest candidate CI run: #46638173260 on `dda16cae26b59539be86ed62177e99e08aea87f9`, completed successfully on 2026-12-01. This is CI evidence, not a live production storefront test.
- PR #6 is titled “Secure first owner setup with verified email”. It changes the bootstrap UI, generated RPC types, and migration `20261201113557_secure_owner_email_bootstrap.sql`.

## Supabase live project

- Project: `Amir Shop`, ref `tzgahaybykspmmieaxpa`; org `ma33702606-max's Org` (`mifdmyefzfzhmgxewosn`); region `eu-north-1`; status `ACTIVE_HEALTHY`; Postgres 17.6.
- Live migration history has 11 versions through `20261201113557_secure_owner_email_bootstrap`.
- Public tables inspected: `games` (1 row), `admin_bootstrap_tokens` (1 row), all others inspected including packages, profiles, orders, payment methods/accounts/proofs, coupons, notifications and order status history (0 rows). RLS is enabled on listed public tables.
- Edge Function `admin-system-health` is ACTIVE with JWT verification enabled.
- No Auth users and no admin profiles currently exist. First owner bootstrap has not been completed.
- No real packages/prices, active payment methods, or receiving accounts are configured. Checkout must remain unavailable; no sample prices or fake payment data should be inserted.
- The verified-owner bootstrap migration is reported applied in live migration history. Its intended flow requires an authenticated user whose email is confirmed and matches the fixed owner email in the app/database; it closes permanently once an admin exists. The frontend check is only UX—database authorization remains the enforcement boundary.

## Live Supabase advisory findings

- Security, performance and health advisor checks report complete coverage. No current critical security findings were returned in this review.
- Warnings include multiple permissive RLS policies for authenticated SELECT/INSERT/UPDATE actions across several tables (10 findings), plus informational checks for two RLS-enabled tables without policies, an unindexed FK on order history, and unused indexes. These are review/performance notes; do not loosen RLS to silence them.
- Prior PR descriptions report the payment proof bucket as private with file type/size restrictions and the order/payment integrity migrations applied. Reconfirm storage configuration during launch review.

## Completed feature areas on the candidate branch

- Arabic-first RTL mobile storefront, black/purple/cyan styling, English/French resources and local SVG catalog artwork.
- Product/category scaffolding for PUBG Mobile, Free Fire, eFootball, FC Mobile, subscriptions and digital codes; unverified entries remain unavailable/coming soon.
- MRU-only package price handling with no invented fixed USD conversion; safe checkout gates until owner-entered package prices and receiving accounts exist.
- Supabase Auth customer account/order history; admin dashboard, games, packages, orders, payments and customer workspace.
- Database-backed order price snapshots, private payment proof handling, manual payment review/status sync, append-only order status history and customer notifications.
- Admin health Edge Function and Realtime notifications/history (sensitive orders/proofs excluded from Realtime).
- GitHub Actions build/typecheck, isolated Playwright browser/accessibility tests, MRU pricing regression check and inactive automation-template validation.

## Remaining owner / launch blockers

1. Complete owner Auth registration/sign-in and email verification, then perform the one-time first-admin activation. The owner must control and access the fixed configured email.
2. Verify first-admin role and test a non-admin access denial; then review whether bootstrap RPC execution should be revoked/disabled after setup as part of a launch hardening follow-up.
3. Enter real MRU package prices based on official Mauritania-eligible sources and real payment receiver details for Bankily, Masrivi, Sedad and Binance; activate only methods with verified active accounts.
4. Test the complete order/proof/admin review lifecycle and customer isolation using a controlled test account/order.
5. Configure verified Resend sender/domain before email delivery; n8n workflow remains a template, not an active connected automation.
6. Set up and verify Vercel production deployment/environment variables, then review mobile RTL and production security end-to-end. No verified live storefront deployment is recorded here.
7. Review the stacked PR chain carefully; do not merge #2/#4/#5/#6 automatically or bypass PR review/testing.
