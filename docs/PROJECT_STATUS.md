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
- Package administration accepts whole-number MRU prices only.
- Payment method records exist for Bankily, Masrivi, Sedad, and Binance.

## Production blockers
- payment_accounts is empty. No customer payment method can be completed until real receiving account details are configured by the owner.
- The only existing package was an invalid USD placeholder (100 UC, price 1 USD); it remains inactive. No fake package prices were added.
- Mauritania-specific official SKUs/prices have not been verified for game top-ups, app subscriptions, or gift cards. These products must remain unavailable for purchase until verification.
- Current order schema is game/package-centric. A generic app-subscription and gift-card checkout requires a reviewed schema migration and order snapshot design.
- First administrator account/bootstrap must be completed using the existing protected one-time flow.

## Safety invariants
- Customer prices are MRU only; do not expose USD or the exchange-rate rule in the storefront.
- Pricing baseline: ceil(official USD price * 50) MRU, without silently adding a margin.
- Historical order totals must remain immutable when catalog prices or the exchange rate change.
- Never invent payment account numbers, product SKUs, regional availability, or prices.
- Never treat a payment screenshot as proof of settlement without manual review.
- Do not alter or delete historical orders or payment proofs as part of catalog cleanup.

## Validation
- GitHub Actions workflow build-and-typecheck succeeded on commit 7e46dd62925cacd90f44126fbe56019f9f58a90f.
- The latest commit (ba0af3ba86a20caad55da40655b5f05f69620957) is running the same workflow; confirm it passes before merge.
- Pull request #2 is a draft and has not been merged or deployed.

## Latest follow-up — 2026-11-30
- Admin package management now retires packages by setting `active=false` and can reactivate them. The UI no longer issues destructive DELETE requests for package rows, preserving historical order references.
- Validation for this follow-up is running in GitHub Actions (`build-and-typecheck`) on commit `c5e8e463403adc6daf0c3c7817b5e31619f866fc`; do not treat it as passed until the check completes successfully.
