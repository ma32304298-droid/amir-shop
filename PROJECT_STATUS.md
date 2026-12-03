# Amir Shop — Project Status & Handoff Memory

Last verified: 2026-12-03 (UTC)
Repository: https://github.com/ma32304298-droid/amir-shop
Owner-facing language: Arabic
Default rule: continue from this file and the live GitHub state; do not ask the user to restate settled requirements.

## 1. Product brief

Amir Shop is a Mauritanian digital-goods storefront.
- Stack: React 18, TypeScript, Vite, Tailwind, Supabase.
- Arabic RTL by default; English and French also supported.
- Visual direction: premium dark interface with purple/cyan accents.
- Customer-facing currency: MRU only.
- Fixed conversion: 1 USD = 50 MRU; round fractional MRU upward.
- Catalog scope: PUBG Mobile, Free Fire, eFootball, FC Mobile top-ups; game subscriptions; app and AI subscriptions; approved social services; gift cards and digital codes.
- Never invent products, packages, availability, or prices. Use official sources or authorized resellers and verify Mauritania/region eligibility and fulfillment before activation.
- Never request/store customer passwords for subscription fulfillment. Prefer legitimate customer-owned accounts and authorized delivery paths.
- Payment methods intended: Bankily, Masrivi, Sedad, Binance. Manual proof review. Never fabricate receiving account numbers or QR codes.
- Do not expose checkout unless a real active receiving account is configured.
- Client-submitted prices are untrusted; the database/server computes totals.
- Payment proof is not payment confirmation. Admin must verify.
- Digital fulfillment is admin-controlled and customer-visible only after delivered state.
- Keep the store unpublished until the user explicitly approves launch.

## 2. Safety boundaries — do not cross without explicit approval

- Do not merge PRs, publish/deploy, or change production hosting.
- Do not apply migrations to the live Supabase project.
- Do not transfer Supabase project ownership or alter owner/bootstrap configuration.
- Do not add real payment account details, fake sample products, placeholder prices, or guessed regional prices.
- Do not mark an order paid based only on a bank notification.
- Do not change main branch as a shortcut; work in feature/documentation branches and PRs.
- Treat all PRs listed below as Draft and unmerged until GitHub confirms otherwise.

## 3. Live Supabase project (read-only context)

- Project ref: tzgahaybykspmmieaxpa
- Organization: ma33702606-max's Org (org ref: mifdmyefzfzhmgxewosn)
- Region: eu-north-1; PostgreSQL 17.6; last known status ACTIVE_HEALTHY.
- User has lost track of the Supabase login email/owner account and tried known accounts.
- No Auth users and no admin profiles existed at last inspection; owner bootstrap not completed.
- No active receiving payment accounts; four payment method types exist but have no active destination.
- payment-proofs bucket: private, 5 MB, image MIME types.
- product-images bucket was public; PR #11 adds 10 MB JPEG/PNG/WebP restrictions.
- catalog_products and order_deliveries were not present on live DB at last inspection because migrations remain unmerged/unapplied.
- Earlier security review: no critical findings, but RLS/performance notes existed; admin_bootstrap_tokens and audit_logs lacked policies. Do not weaken RLS to silence warnings.

## 4. GitHub pull request stack

All PRs below were confirmed open, Draft, and unmerged on 2026-12-03. Recheck current GitHub metadata before changing anything.

| PR | Branch | Base | Purpose |
|---|---|---|---|
| #8 | feature/usd-to-mru-catalog-pricing | feature/verified-owner-bootstrap | USD-to-MRU conversion, 50 MRU/USD, ceil |
| #9 | feature/general-digital-catalog | feature/usd-to-mru-catalog-pricing | General catalog schema, source/region/fulfillment metadata, admin catalog |
| #10 | feature/catalog-orders-schema | feature/general-digital-catalog | Backward-compatible catalog order snapshots and DB pricing |
| #11 | feature/catalog-storefront-checkout | feature/catalog-orders-schema | Public catalog, checkout, secure payment-proof submission, product image storage limits |
| #12 | feature/manual-digital-fulfillment | feature/catalog-storefront-checkout | Admin-only fulfillment records; customers see delivery only after delivered |
| #13 | feature/order-notifications | feature/manual-digital-fulfillment | DB-driven customer/admin order notifications and notification center |
| #14 | feature/catalog-price-freshness | feature/order-notifications | Published prices require source verification within 7 days |
| #15 | feature/payment-account-safety | feature/catalog-price-freshness | Active receiving accounts require account number or HTTPS QR |

Key latest heads recorded:
- #13: eb3d6c75860959730549161bbe81986ff8aac610
- #14: 431535aacfaa6e25afa2c4c014e757bce202e048
- #15: 59ce787cde7f0e84b58c02c6dcf2f177fac8fa05

PR #15 workflow run 47222531643: both jobs succeeded on 2026-12-03:
- build-and-typecheck: success
- storefront-e2e: success (Chromium installed; browser tests completed)
Static validators for workflow template, MRU pricing, catalog checkout, fulfillment, notifications, source freshness, and payment destinations all passed.

At the last metadata check, PR #14 was mergeable; one earlier query briefly returned mergeable=false. Always refresh metadata rather than assuming. PR #13 head had changed since the earlier handoff; inspect the complete base/head chain and whether later stacked branches include the latest ancestor commits before any merge/rebase. Do not merge to fix this automatically.

PR links:
- https://github.com/ma32304298-droid/amir-shop/pull/8
- https://github.com/ma32304298-droid/amir-shop/pull/9
- https://github.com/ma32304298-droid/amir-shop/pull/10
- https://github.com/ma32304298-droid/amir-shop/pull/11
- https://github.com/ma32304298-droid/amir-shop/pull/12
- https://github.com/ma32304298-droid/amir-shop/pull/13
- https://github.com/ma32304298-droid/amir-shop/pull/14
- https://github.com/ma32304298-droid/amir-shop/pull/15

## 5. Catalog research — do not treat research as approved stock

- Spotify official Mauritania page was found with reference prices: Individual $3.29/mo = 165 MRU; Student $1.69 = 85 MRU; Duo $4.49 = 225 MRU; Family $5.79 = 290 MRU. Research only; confirm current official pricing, eligibility, plan restrictions, and legitimate fulfillment before activation.
- Garena Shop2Game MENA page showed Free Fire denominations, but MENA availability does not prove Mauritania eligibility or payment support. Do not seed as Mauritania until verified.
- Garena support identifies official channels (PagoStore or in-game); country pricing/payment differs.
- FC Mobile / eFootball Coda reseller pages previously showed US-region prices only; do not apply US prices to Mauritania.
- Netflix search snippets and opened page were inconsistent/geolocated elsewhere; no verified Mauritania plan breakdown yet.
- OpenAI pricing pages showed US prices and localization may vary. Mauritania was listed among supported countries; this does not establish a local price.
- PUBG top-up domain must be the genuine midasbuy.com; do not use the typo domain midazbuy.com.
- No catalog products or prices were activated/seeded.

## 6. Current blockers / next tasks

1. Continue official-source research by product and country:
   - Check whether Shop2Game/PagoStore actually offers Mauritania and what exact package prices/payment methods apply.
   - Check genuine Midasbuy for Mauritania availability.
   - Verify eFootball and FC Mobile authorized reseller coverage for Mauritania.
   - Verify current official local prices for subscriptions and the permitted fulfillment method.
   - Store evidence/source URL, country/region, checked date, currency, package details, and fulfillment method. If any part is uncertain, leave product inactive.
2. Review PR branch ancestry and latest heads for #13–#15; confirm stacked branches include all intended ancestor commits. No automatic rebase/merge.
3. Add a structured admin source-verification workflow if needed; PR #14 already enforces a 7-day freshness window.
4. Payment automation is future work. Android notification-listener companion may detect candidate transfers, but require human confirmation; never auto-mark paid solely from notification text.
5. Supabase owner access recovery/transfer remains unresolved; do not perform changes without verified ownership and explicit approval.
6. Hosting: no confirmed Vercel/Netlify project/deployment associated at last check. Avoid creating a production deployment or exposing main.

## 7. Conversation handoff protocol

When a new ChatGPT conversation starts:
1. Read this file first from the GitHub repository's default branch and inspect open PRs/current workflow runs for fresh truth.
2. Do not rely on this file for volatile GitHub statuses without refreshing them.
3. Continue from the exact next task in section 6.
4. After meaningful changes, update this file in a documentation branch/PR (not directly on main) with date, commit/PR links, test results, blockers, and next step.
5. Keep a short user-facing Arabic handoff summary: what changed, what passed, what remains, and the one next action.
6. Do not ask the user to repeat requirements already written here.

This document is a handoff snapshot, not proof that a live database migration, merge, deployment, or payment activation occurred.
