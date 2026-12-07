# Amir Shop — implementation and production status

Last verified: 2026-11-30 (UTC)

## Project and workflow
- Repository: `ma32304298-droid/amir-shop`; default branch is `main`.
- PR #2 (`feature/catalog-pricing-and-products`) contains the mobile-first storefront, catalog/checkout safety and original artwork. It is open and not merged/deployed.
- PR #3 (`feature/admin-customer-workspace`) is stacked on PR #2 and adds the admin/customer workspace. It is open and not merged.
- No Vercel team or linked deployment project was returned by the connected Vercel integration; deployment status is therefore not verified.
- GitHub Actions build/typecheck is already configured. Playwright browser smoke tests and n8n template validation have now been added to PR #2 CI.

## Storefront
- Arabic-first RTL, dark black/violet/cyan visual system; English and French language resources.
- Games in scope: PUBG Mobile, Free Fire, eFootball, FC Mobile.
- Category cards include game top-ups, game memberships, app subscriptions, and gift cards/codes. Unverified products remain clearly marked as coming soon.
- Customer prices must be MRU only.
- No fixed USD/MRU conversion is used. Customer-facing prices are integer MRU entered and verified by the owner against an official Mauritania-eligible source; do not infer prices from another country or currency.
- Metadata was updated from the stale Replit placeholder to Arabic Mauritania store metadata.

## Live Supabase audit (read-only)
- Project status: ACTIVE_HEALTHY.
- Current table counts: games 1; packages 0; profiles 0; orders 0; payment methods 0; payment accounts 0; payment proofs 0; coupons 0; notifications 0; audit logs 0; bootstrap-token rows 1 (unused).
- The production `payment-proofs` bucket is verified private, limited to 5 MiB, and restricted to JPEG, PNG, WebP.
- Migration history lists these versions as applied: `20261128155307`, `20261130162328`, `20261130162500`, `20261130163557`, `20261130194536`, `20261130194542`, `20261130195021`, `20261130195253`.
- Order-price snapshot, payment-proof amount/method validation, private proof storage, and proof-review status synchronization are present in the live database.
- Source for the live `20261130195021_sync_order_status_after_payment_proof_review` migration was missing from the feature branch and has been restored in version control.
- No payment accounts/methods or approved packages are configured; therefore customer checkout cannot yet be completed.
- First administrator bootstrap is not completed. There are zero profiles; one unused bootstrap-token hash row exists and the function enforces a 24-hour window. The plaintext token cannot be recovered from its hash.
- Supabase still reports a warning for the one-time SECURITY DEFINER bootstrap RPC being executable by authenticated users. It is guarded by sign-in, no-existing-admin, single-use token and 24-hour expiry; review and revoke the grant after first-admin setup. Audit logs have no policies, intentionally leaving them inaccessible through the public API until a trusted admin/backend access path is designed.

## Payment and order safety
- Launch payment flow remains manual: Bankily, Masrivi, Sedad, Binance; owner must configure genuine receiving account details.
- Never automatically approve a payment based only on a screenshot, SMS, webhook or email.
- Order total is calculated by a database trigger from the active package MRU price and quantity; order commercial fields are immutable after creation.
- Payment proof amount/status are derived from the owned pending order.
- Manual proof review updates pending order status to paid/rejected through a database trigger. Fulfillment remains manual.

## Email and automation integrations
- Resend connector is connected, but no sending domain is configured. Three transactional templates (order received, payment proof received, status update) now exist as drafts without a sender; none are published or sent.
- n8n is not connected or hosted. An importable, inactive admin-alert workflow and setup guide are included. It requires a backend-only authenticated webhook, n8n credentials, admin email and verified sender; it does not approve or fulfill payments.
- Playwright is installed only in the isolated E2E runner folder during CI to avoid modifying the PNPM lockfile; test environment uses mocked Supabase responses and never touches production.

## Remaining launch blockers
1. Configure the first administrator through the owner-controlled bootstrap flow; then revoke/disable the bootstrap RPC grant/token.
2. Configure real receiving account details and enable only payment methods that have an active account.
3. Verify official regional SKUs/prices and add approved packages; no catalog/package is currently available for purchase.
4. Review PR #2 and PR #3 together; PR #3 needs its base branch synchronized after PR #2 advances.
5. CI build/typecheck and four browser tests are green on PR #2's latest tested head.
6. Configure Resend verified sender domain before publishing/sending templates.
7. Deploy n8n to an owner-controlled host, set credentials, and wire a server-side signed webhook with idempotency before activation.

## Latest validation checkpoint
- CI run 46543750743 on commit `10adf2b9` passed build/typecheck, n8n template validation, Chromium installation, and all six Playwright browser tests. CI run 46543670875 on commit `6d5825a3` also passed build/typecheck and the four earlier browser tests.
- The test suite covers storefront/catalog, mobile account navigation, language direction switching, no-verified-packages/no-purchase safety, orders/admin deep links, and accessibility scanning.
- The earlier browser failure was only strict-mode locator ambiguity; locators were fixed and the latest run is green.
- PR #3's earlier CI failed on an implicit-any TypeScript error in admin orders. The explicit Order type fix is committed on that branch, but it has no fresh CI run.
- PR #3's mergeability remains unresolved because its base advanced. Synchronize the stacked branch after PR #2 review; do not merge either PR yet.

## Catalog verification follow-up
- Official-source research for Mauritania is documented in `docs/catalog-research-baseline.md`.
- Midasbuy Senegal/Cameroon and EA Morocco prices are not valid Mauritania prices; Garena and Konami confirm regional price variation.
- No MRU SKUs or prices are verified, so no package records were created or enabled.


## Additional quality gates and pricing correction (2026-12-01)
- Added an isolated axe accessibility audit using `@axe-core/playwright` to the browser CI; it checks WCAG 2.0/2.1 A/AA tags and gates serious/critical violations. A later run passed after contrast fixes; verify the latest head separately.
- Added a static regression check that admin package prices are entered, edited, and saved as whole-number MRU directly. Removed the old fixed `1 USD = 50 MRU` conversion from the admin packages form. The catalog must never invent a fixed FX conversion.
- Added the MRU pricing validator to CI. Latest run pending.
- No external repository source code was copied; only the official axe integration package is used. The reference project is documented with its license.


## Latest PR #2 follow-up
- PR #2's six-test Playwright run on `10adf2b9` is green, including deep-link smoke coverage. A subsequent commit adds explicit unauthenticated Supabase auth mocking; its CI run is pending.
- The old fixed USD conversion has been removed from the package admin editor and guarded by a regression check.
- Axe initially reported low-contrast muted text; the muted theme and storefront labels were brightened, and the next axe run passed.


## Current security audit (2026-12-01)
- Read-only Supabase security checks report one warning: `public.bootstrap_first_admin(text)` is a `SECURITY DEFINER` function executable by authenticated users. This is part of the first-admin bootstrap path and must be reviewed before launch; after the owner completes bootstrap, revoke public/anon/authenticated execute privileges and verify the function can no longer be called through the Data API.
- `admin_bootstrap_tokens` and `audit_logs` have RLS enabled with no policies. This is intentional deny-by-default; do not add broad client policies. Audit logging should be accessed only through a trusted server-side/admin path.
- Production schema still contains legacy `price_usd`, `currency`, `custom_price`, `app_settings.dollar_rate`, and `settings.usd_rate` columns/defaults. Current storefront/admin flows must ignore legacy FX fields and use `packages.price` as the authoritative MRU amount. Do not drop legacy columns without a reviewed migration and compatibility check.
- Current live table inspection confirms zero packages, profiles, orders, payment methods, payment accounts, and payment proofs; one game and one unused bootstrap-token hash row. Checkout remains intentionally unavailable until the owner completes setup.
