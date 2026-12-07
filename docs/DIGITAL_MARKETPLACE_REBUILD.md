# Amir Shop Digital Marketplace Rebuild

## Decision

Rebuild the customer storefront and administration experience as a premium digital marketplace inspired by the capabilities documented in `rakibhossainporosh/Digital-product-ecommerce` (NexusKey), while retaining Amir Shop's current deployable React/Vite + Supabase architecture for the first migration phase.

This is a new isolated branch. The existing `main` branch, live Supabase project, existing customer/order data, and production deployment are not changed.

## Source repository audit

Audited on 2026-12-06:

- Source repository: https://github.com/rakibhossainporosh/Digital-product-ecommerce
- Default branch: `main`, head `dbba8e8ca5754259c4d057d1e95bfd0e61007fd3`
- GitHub reports 2 stars, 0 forks, 508 tracked tree entries, repository size 678 KB.
- Stack: Laravel 13 / PHP 8.3+, React 19, Inertia 3, Tailwind CSS 4, Filament 5, Pest 5.
- README documents license-key stock locking, automated digital fulfillment, supplier API provisioning, wallet ledger, reseller pricing, promo codes, login/device audit, admin analytics, roles/permissions, support chatbot, and a Filament admin suite.
- The repository metadata reports `license: null`, and fetching `LICENSE` returns 404, even though README and composer.json claim MIT. Do not copy or redistribute its source files until the actual license grant is confirmed. Reimplement capabilities independently in Amir Shop for now.
- The source project uses BDT and UddoktaPay/bKash examples; these are not Mauritanian payment integrations. Replace with MRU and the approved local manual payment workflow.
- The source uses a Laravel/PHP server. It cannot be deployed as the existing Vercel static Vite application without a separate PHP runtime/hosting architecture.
- Demo seeders create `admin@example.com` and `manager@example.com` with the password `password`. Never deploy or reuse those credentials.

## Amir Shop requirements that remain authoritative

- Brand: Amir Shop / متجر أمير الرقمي الموريتاني.
- Arabic is the default language and must render RTL; retain English and French.
- Premium marketplace visual direction: near-black / antique gold, high-contrast editorial typography, rich hero artwork, dense but legible category navigation, polished product cards, responsive mobile layout.
- Currency is MRU only. Convert USD reference prices at the fixed owner rule of 1 USD = 50 MRU, rounding up to the next whole MRU.
- Local payment methods: Bankily, Masrivi, Sedad, Binance; only show methods with configured receiving destinations. Manual proof review remains the initial payment path.
- Only approved, region-compatible digital products and authorized fulfillment sources may be activated.
- Existing game top-ups and product catalog must not be seeded with invented prices or fake availability.
- Keep current Supabase security invariants: server/database-authoritative prices, immutable order snapshots, private proof storage, customer-scoped access, audited admin actions, and explicit role checks.
- Never expose service-role keys or other server secrets to browser code.

## Planned implementation phases

1. **Marketplace shell and design system**
   - Replace the generic violet/cyan presentation with the black/gold premium marketplace identity.
   - Build responsive category sidebar/navigation, search, language control, customer account entry points, and mobile navigation.
   - Keep the storefront data-backed; do not invent prices, stock, ratings, or delivery promises.

2. **Digital catalog**
   - Normalize category presentation for game top-ups, game subscriptions, app subscriptions, AI subscriptions, gift cards/codes, and approved digital services.
   - Product detail pages must display region/platform/fulfillment requirements and only show verified active offers.
   - Keep unsupported categories visibly unavailable rather than implying inventory exists.

3. **Customer commerce**
   - Cart/checkout, order history, proof upload, status timeline, purchased digital library, protected key/code reveal, and support.
   - Use immutable price snapshots and database-authoritative totals.

4. **Digital inventory and fulfillment**
   - Adapt the source design concepts: key stock lifecycle, atomic reservation/allocation, bulk import validation, supplier API adapter, idempotent fulfillment, retry/reconciliation, and manual service fulfillment.
   - Implement concurrency-safe operations through Supabase PostgreSQL transactions/RPCs or a trusted server-side worker; never allocate inventory from client-side code.

5. **Wallet, reseller, promotions, and administration**
   - Audited double-entry wallet ledger only if enabled by the owner; no client-side balance mutation.
   - Reseller tiers and private prices, promo validation, RBAC, admin audit history, product/key/order/customer/payment management, sales and stock analytics.
   - First admin remains owner-email-controlled; never reuse demo credentials.

6. **Verification and deployment**
   - Add regression validators and browser tests for Arabic RTL, mobile navigation, product availability, checkout totals, proof access, role boundaries, and fulfillment idempotency.
   - Deploy only to a protected Preview environment first. No production deployment, live migration, payment receiver change, or destructive data operation without separate explicit approval.

## Hosting decision

For the first pass, keep the existing Vite/Supabase/Vercel deployment path so Preview testing remains possible. A full Laravel/Inertia adoption would require a PHP-capable host and a planned database/auth migration; it is not a drop-in replacement for the current static Vercel project. Revisit that architectural switch only after the independent marketplace implementation and migration plan are validated.

## Current branch

`rebuild/digital-marketplace-gold` was created from the latest tested admin/catalog feature branch. This document is the initial migration contract; implementation changes must be added in follow-up commits with tests.
