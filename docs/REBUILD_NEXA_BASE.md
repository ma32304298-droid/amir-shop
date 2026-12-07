# Amir Shop — Nexa Storefront Rebuild

## Source base
- Source repository: https://github.com/neuralforgeio/Nexa-Store
- Live reference: https://nexastoregame.vercel.app
- License: MIT; retain the original LICENSE notice and attribution.
- This branch adopts the Nexa Store Next.js storefront, cart, product/game schemas, storefront UX, admin/developer console, chat, order tracking, promotion/banner engine, site controls, Telegram operations bot, and tests as the new primary root app.

## Original Amir Shop preserved
- The previous Amir Shop workspace remains under `artifacts/amir-shop`.
- Its Supabase schema/types, product and order flow, Mauritanian MRU pricing rules, and manual payment code are preserved as migration references.
- This is a separate rebuild branch; no main merge or Production deployment is made.

## Planned integration (not yet implemented)
1. Translate all storefront and admin/developer UI into Arabic-first with RTL support; keep English/French selectable.
2. Replace Nexa's WhatsApp-only checkout with an order/payment choice that supports the existing manual Bankily, Masrivi, Sedad, and Binance proof workflow; WhatsApp can remain as optional support/fulfillment.
3. Add Amir Shop currency/pricing: USD reference × 50 MRU, rounded upward, and do not trust client totals.
4. Port order/payment verification and admin approval into Nexa's server-side API/domain layer, preserving immutable order price snapshots and protected proof uploads.
5. Connect Supabase only after isolated schema migration, role/RLS review, and test accounts; do not apply migrations to the live project automatically.
6. Inspect and selectively implement NexusKey-style features (atomic stock, ledger wallet, reseller tiers, coupon usage constraints) only after the source license is verified. Its README claims MIT, but the fetched repository has no LICENSE file, so do not copy its source code yet.

## Verification
- Root Next.js build passed locally in the isolated cloud workspace after excluding the legacy Amir workspace and monorepo helper libraries from the root Next TypeScript include set.
- This is not yet an integrated payment release; preview and end-to-end payment tests remain pending.
