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
- Pricing baseline owner-approved earlier: official USD price × fixed 50 MRU/USD, rounded up. No hidden margin, fake SKU, or unverified regional price.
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
4. Review and merge PR #2, then PR #3; do not merge or deploy automatically.
5. Wait for CI build/typecheck and browser tests to pass; review any failures.
6. Configure Resend verified sender domain before publishing/sending templates.
7. Deploy n8n to an owner-controlled host, set credentials, and wire a server-side signed webhook with idempotency before activation.

## Latest validation checkpoint
- Build/typecheck passed on the E2E-integration commit `7741591e`; the n8n template validator also passed.
- Browser tests did not run because Chromium install on `ubuntu-latest` failed: Playwright 1.56.1 does not support the runner's Ubuntu 26.04. The E2E job has been pinned to Ubuntu 24.04 and manual dispatch is enabled. A fresh run is pending.
- PR #3's earlier CI failed on an implicit-any TypeScript error in admin orders. The error was fixed on its branch by replacing the `any` order model with an explicit type; the updated branch needs a fresh CI run.
- PR #3 is currently reported non-mergeable after PR #2's base branch advanced. Update/synchronize the stacked branch after PR #2 review; do not merge either PR yet.

## Catalog verification follow-up
- Official-source research for Mauritania is documented in `docs/catalog-research-baseline.md`.
- Midasbuy Senegal/Cameroon and EA Morocco prices are not valid Mauritania prices; Garena and Konami confirm regional price variation.
- No MRU SKUs or prices are verified, so no package records were created or enabled.

## E2E test correction
- The first browser run installed Chromium and passed language switching; two tests exposed strict-mode locator ambiguity (duplicate header/footer text/links), not application failures.
- Test locators were narrowed on commit `551e1dd3`; the rerun is pending.
