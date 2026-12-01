# Amir Shop — implementation status

Last updated: 2026-11-30

## Current delivery
- Storefront homepage rebuilt for mobile-first RTL Arabic with a dark premium visual system and violet/cyan accents.
- Original bundled SVG artwork is included for PUBG Mobile, Free Fire, eFootball, FC Mobile, game memberships, app subscriptions, and gift cards. These are store illustrations, not misleading claims of official publisher artwork.
- Home page reads active games from Supabase, supports search, lazy-loads artwork, and links to each game's package page.
- Category cards introduce game top-ups, game memberships, app subscriptions, and digital gift cards/codes. Unverified categories are explicitly marked as coming soon.
- Arabic is the default language; Arabic, English, and French resources are present with a language switcher.
- Public navigation no longer exposes the admin route.
- Admin game list uses Arabic labels and can preview bundled local artwork.
- Checkout verifies that the game is active, the selected package belongs to that game, and the package is active with a positive MRU price. Only payment methods with an active receiving account are selectable.
- Package administration accepts the source price in USD and calculates the stored whole-number MRU amount using the fixed owner-approved rate of 1 USD = 50 MRU (rounded up to the next whole MRU).
- Payment method records exist for Bankily, Masrivi, Sedad, and Binance.

## Production blockers
- payment_accounts is empty. No customer payment method can be completed until real receiving account details are configured by the owner.
- The only existing package was an invalid USD placeholder (100 UC, price 1 USD); it remains inactive. No fake package prices were added.
- Mauritania-specific official SKUs/prices have not been verified for game top-ups, app subscriptions, or gift cards. These products must remain unavailable for purchase until verification.
- Current order schema is game/package-centric. A generic app-subscription and gift-card checkout requires a reviewed schema migration and order snapshot design.
- First administrator account/bootstrap must be completed using the existing protected one-time flow.

## Safety invariants
- Customer prices are MRU only; do not expose USD or the exchange-rate rule in the storefront.
- Pricing baseline: official USD package price × fixed rate 50 MRU/USD, rounded up to the next whole MRU; no silent margin or floating exchange-rate lookup.
- Historical order totals must remain immutable when catalog prices or the exchange rate change.
- Never invent payment account numbers, product SKUs, regional availability, or prices.
- Never treat a payment screenshot as proof of settlement without manual review.
- Do not alter or delete historical orders or payment proofs as part of catalog cleanup.

## Validation
- GitHub Actions workflow build-and-typecheck succeeded on commit 7e46dd62925cacd90f44126fbe56019f9f58a90f.
- Latest CI run 46472888337 failed during TypeScript checking because the payment-proof insert omitted the generated required amount field. The database trigger remains authoritative and overwrites the submitted placeholder amount. A fix is now being committed; rerun CI before claiming success.
- Pull request #2 is a draft and has not been merged or deployed.

## Latest follow-up — 2026-11-30
- Admin package management now retires packages by setting `active=false` and can reactivate them. The UI no longer issues destructive DELETE requests for package rows, preserving historical order references.
- GitHub Actions `build-and-typecheck` passed on the latest documented follow-up commit `7a07a61e82147c406b8b06ca4093e615c44dae64`.

## Live database audit — 2026-11-30 (read-only)
- Connected Supabase project is healthy; the live schema contains five game rows, one package row, zero orders, zero configured payment accounts, and zero administrator profiles.
- The sole package is the previously identified invalid USD placeholder and remains inactive; it must not be sold.
- The first-admin bootstrap has not yet been completed. Do not expose the admin panel or enable checkout until owner-controlled bootstrap and review are complete.
- Security review found one Supabase linter warning: the one-time `public.bootstrap_first_admin(text)` function is SECURITY DEFINER and executable by authenticated users. Its token/one-admin guards are intentional for bootstrap, but the warning must be reviewed and the bootstrap endpoint disabled or further constrained after the first administrator is established.
- Checkout currently accepts the client-submitted `total_amount` under the insert policy. Before real sales, enforce price calculation and package/game validation in the database or a trusted server-side checkout function; client-side validation alone is not a security boundary.
- No live schema or customer data was changed during this audit.


## Follow-up security migration — 2026-11-30
- Added `artifacts/amir-shop/supabase/migrations/20261130170000_secure_order_price_snapshot.sql` to the feature branch.
- The migration adds invoker-rights database triggers that derive order totals from the active package's whole-number MRU price, validate that the game/package relationship is active, and preserve the commercial snapshot during later order updates.
- Payment-proof inserts derive their amount and pending status from the owned pending order instead of trusting browser-submitted values.
- The migration is committed to the pull-request branch only. It has NOT been applied to the live Supabase database.
- The order form no longer sends `total_amount` or payment-proof `amount`; the database trigger remains authoritative even if a modified client submits those fields.
- Before application, validate it against a disposable/staging database with tests for forged totals, inactive packages/games, mismatched game/package IDs, cross-user order IDs, proof amount tampering, and normal admin status updates.
- Real checkout remains blocked until this migration is reviewed/applied, real payment receiving accounts are configured, and the first administrator bootstrap is completed.


## Payment-proof privacy hardening — 2026-11-30
- Added `20261130173000_private_payment_proofs_and_method_validation.sql` on the feature branch.
- The migration changes the `payment-proofs` storage bucket from public to private, caps uploads at 5 MiB, and restricts MIME types to JPEG, PNG, and WebP.
- This matches the admin order screen, which already uses short-lived signed URLs to display proof images. Existing object bytes are not deleted or rewritten.
- A database trigger now rejects proof submissions unless the selected payment method is active and has an active receiving account.
- Applied to the connected Supabase project on 2026-11-30 (migration history version `20261130194542`). The live bucket is now private, limited to 5 MiB, and accepts JPEG/PNG/WebP only. Existing object contents were preserved.
- Production audit confirmed the current payment-proofs bucket is public with no size or MIME restrictions. Treat this as a launch blocker until the migration is applied and verified.


## Payment architecture — launch-safe phased approach
- Launch phase uses manual Bankily, Masrivi, Sedad, and Binance transfer instructions with a private proof upload and owner/admin review. No payment provider subscription or transaction fees are required for this phase.
- Checkout/payment UI is kept provider-neutral so a future official gateway can be added behind a server-side adapter without changing the order model or trusting browser redirects.
- Future API gateway phase requires merchant onboarding, documented production API access, signed webhook verification, amount/currency/order-reference matching, idempotency, replay protection, and server-side reconciliation. No provider credentials belong in the browser.
- Optional SMS-assisted verification is a later owner-operated companion service only if the owner has a dedicated Android phone and the bank apps send reliable transaction notifications. It must be opt-in, process only narrowly scoped transaction alerts, store minimal data, match exact amount/reference/account/time, prevent duplicate event use, and never mark an order paid from an untrusted or ambiguous SMS. It must not request bank passwords, PINs, OTPs, or remote-control permissions.
- The SMS companion is not implemented or enabled yet; Android SMS permissions and distribution constraints require a separate review. No SMS inbox access or phone-side agent is assumed.
- Until a trustworthy bank API or independently verified transaction feed exists, all payments remain pending until manual settlement review. A screenshot or client-side success page is not settlement confirmation.


## Live follow-up — order review and RLS hardening (2026-11-30)
- Applied migration `20261130195021_sync_order_status_after_payment_proof_review`: approving a payment proof moves a pending order to `paid`; rejecting a proof moves a pending order to `rejected`. The proof review and order transition are one database transaction.
- Applied migration `20261130195253_private_admin_helper_and_rls_performance`: administrator checks now use a non-exposed `private.is_admin()` helper, eliminating recursive self-queries from administrator policies; redundant authenticated read policies were removed and payment-method foreign-key indexes were added.
- Supabase security advisor now reports only the intentional one-time `public.bootstrap_first_admin(text)` SECURITY DEFINER warning plus informational locked-down tables (`admin_bootstrap_tokens`, `audit_logs`). Do not revoke bootstrap execution until the first administrator is established; afterward, revoke it.
- Live data audit: 5 game rows, 0 active packages, 0 active payment accounts, 0 orders, and 0 administrator profiles. Checkout is intentionally unavailable until the owner adds verified MRU packages, real receiving accounts, and completes first-admin bootstrap.
- No existing order, customer, or proof rows were deleted or rewritten.


## Admin dashboard readiness follow-up (2026-12-01)
- Added a dashboard checklist with live counts for active packages, active payment methods, and active receiving accounts. It links to the corresponding admin settings and clearly warns when store setup is incomplete. No automatic activation or payment is performed.
- Removed the legacy USD/50 conversion from this branch's admin package editor; prices are entered directly in whole MRU.
- Updated CI to run the same build/typecheck, workflow/pricing validators, Playwright and axe accessibility checks as the storefront PR. Latest CI on this head is pending.
