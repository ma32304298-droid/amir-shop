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
| #16 | docs/project-status-memory | main | This durable handoff document |

Key latest heads recorded:
- #13: eb3d6c75860959730549161bbe81986ff8aac610
- #14: 431535aacfaa6e25afa2c4c014e757bce202e048
- #15: 59ce787cde7f0e84b58c02c6dcf2f177fac8fa05
- #16: ff33b4698c12c9a92d826e016304cb9035c16559

PR #15 workflow run 47222531643: both jobs succeeded on 2026-12-03:
- build-and-typecheck: success
- storefront-e2e: success (Chromium installed; browser tests completed)
Static validators for workflow template, MRU pricing, catalog checkout, fulfillment, notifications, source freshness, and payment destinations all passed.

PR #16 is an independent documentation-only Draft PR targeting main. Its mergeability was rechecked and is true. It is not merged. The file currently lives on branch docs/project-status-memory.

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
- https://github.com/ma32304298-droid/amir-shop/pull/16



### Branch ancestry check (2026-12-03)
GitHub compare results:
- PR #13 head eb3d6c75860959730549161bbe81986ff8aac610 is 16 commits ahead of PR #12 head bfda3730d4d307b480fd9990e56f07cca4ab5896.
- PR #14 head 431535aacfaa6e25afa2c4c014e757bce202e048 is DIVERGED from the latest PR #13 head: 8 commits ahead and 6 behind, merge base 3f578d4d73ef1a1d09d04dd13cf12272d3dc54bf. This means PR #14 does not include six commits now present in PR #13.
- PR #15 head 59ce787cde7f0e84b58c02c6dcf2f177fac8fa05 is 6 commits ahead of PR #14 head with no commits behind.
- Do not merge PR #14/#15 until this ancestry divergence is resolved and CI is rerun on the corrected stack. No rebase/force-push was performed.

## 5. Catalog research — do not treat research as approved stock

Research date: 2026-12-03. No product is activated or seeded by these findings.

### Free Fire
- Garena's Shop2Game MENA storefront currently shows 100+10 diamonds for US$1, 210+21 for US$2, 530+53 for US$5, 1,080+108 for US$10, and 2,200+220 for US$20. Source page: https://shop2game.com/?channel=299999&language=en
- This is MENA-level pricing only. It does not establish that Mauritania is an eligible country or that any listed payment method works for Mauritanian buyers. Do not convert these prices into MRU or publish them until the country/account eligibility and checkout options are verified.
- Garena regional official top-up pages show that payment methods and package availability are region-specific. No authoritative Mauritania-specific Garena price/checkout was verified.
- A Mauritanian third-party service Bedel advertises Free Fire and PUBG top-ups with local wallets, but its public page alone does not prove publisher authorization. Treat it as an unverified lead, not an approved supplier.

### PUBG Mobile
- Midasbuy's own FAQ says users must select their country/region and that available local payment methods depend on region; purchases credit the game account directly. Official FAQ: https://cdn.midasbuy.com/oversea_web/faq/faq.html
- Directly opening the genuine Midasbuy Mauritania route https://www.midasbuy.com/midasbuy/mr/buy/pubgm redirected to /midasbuy/mr/soon/pubgm, indicating service unavailable for this region at the time checked.
- A search result on the misspelled domain midazbuy.com claimed MRU packages and Mauritania bank transfer. This is not the genuine Midasbuy domain and must be treated as suspicious/impersonation; never use it or its prices.
- No verified Mauritania Midasbuy package pricing was found. Do not seed PUBG offers from the typo domain.

### EA SPORTS FC Mobile
- EA's official support says FC Points/Silver may be bought in-game, through its Coda-operated official webstore, or supported third-party providers. It lists supported countries for each online store.
- Mauritania is absent from the official webstore and Codashop supported-country lists; Morocco is listed. Therefore do not use Coda webstore/Codashop regional pricing as Mauritania pricing. In-game purchase may still be possible; verify actual Mauritanian Google Play/App Store availability and price before offering.
- Official EA support: https://help.ea.com/ar/articles/ea-sports-fc/fc-mobile/fc-mobile-points-and-silver/
- Official EA announcement that Coda operates the webstore: https://www.ea.com/games/ea-sports-fc/fc-mobile/news/fc-mobile-webstore-launch

### eFootball
- Konami says coin prices vary by country/region. Recent currency/price announcements cover selected countries (including Algeria, Egypt, Nigeria and others), but no verified Mauritania-specific package price or authorized Mauritania reseller was found in this check.
- Use the in-game store's actual Mauritania account/storefront price as the authoritative source if available; otherwise leave inactive.
- Example official notice: https://www.konami.com/efootball/en-us/topic/news/6011

### Other services
- Spotify reference prices previously found on its official Mauritania page: Individual $3.29/mo = 165 MRU; Student $1.69 = 85 MRU; Duo $4.49 = 225 MRU; Family $5.79 = 290 MRU. Research only; recheck current official price, student eligibility, same-address rules, and legitimate fulfillment before activation.
- Netflix search snippets and opened page were inconsistent/geolocated elsewhere; no verified Mauritania plan breakdown yet.
- OpenAI pricing pages showed US prices and localization may vary. Mauritania was listed among supported countries; this does not establish a local price.
- No catalog products or prices were activated/seeded.

## 6. Current blockers / next tasks

1. Continue official-source research by product and country:
   - Confirm whether Mauritania is selectable in Shop2Game/PagoStore and what exact packages/payment methods are actually offered.
   - Find a genuine authorized Mauritania route for PUBG; genuine Midasbuy currently redirects the MR route to a "soon" page.
   - Verify in-game local store prices for FC Mobile and eFootball; do not use Morocco/US prices for Mauritania.
   - Verify current official local prices for subscriptions and the permitted fulfillment method.
   - Store evidence/source URL, country/region, checked date, currency, package details, and fulfillment method. If any part is uncertain, leave product inactive.
2. Review PR branch ancestry and latest heads for #13–#15; confirm stacked branches include all intended ancestor commits. No automatic rebase/merge.
3. Add a structured admin source-verification workflow if needed; PR #14 already enforces a 7-day freshness window.
4. Payment automation is future work. Android notification-listener companion may detect candidate transfers, but require human confirmation; never auto-mark paid solely from notification text.
5. Supabase owner access recovery/transfer remains unresolved; do not perform changes without verified ownership and explicit approval.
6. Hosting: no confirmed Vercel/Netlify project/deployment associated at last check. Avoid creating a production deployment or exposing main.

## 7. Conversation handoff protocol

When a new ChatGPT conversation starts:
1. Read this file first from branch docs/project-status-memory until PR #16 is merged; after merge, read from main.
2. Inspect open PRs/current workflow runs for fresh truth. Do not rely on this file for volatile GitHub statuses without refreshing them.
3. Continue from the exact next task in section 6.
4. After meaningful changes, update this file in the documentation branch/PR (not directly on main) with date, commit/PR links, test results, blockers, and next step.
5. Keep a short user-facing Arabic handoff summary: what changed, what passed, what remains, and the one next action.
6. Do not ask the user to repeat requirements already written here.

This document is a handoff snapshot, not proof that a live database migration, merge, deployment, or payment activation occurred.


## 8. Fresh verification update (2026-12-03, later UTC check)

Live GitHub metadata was refreshed for PRs #13–#16:
- #13 remains open, Draft, unmerged, mergeable=true; head `eb3d6c75860959730549161bbe81986ff8aac610`.
- #14 remains open, Draft, unmerged, mergeable=true; head `431535aacfaa6e25afa2c4c014e757bce202e048`.
- #15 remains open, Draft, unmerged, mergeable=true; head `59ce787cde7f0e84b58c02c6dcf2f177fac8fa05`.
- #16 remains open, Draft, unmerged, mergeable=true; head `140a59eec14875caa8758d4bb6b3591930b29e69`.
- Rechecked compare #13 head -> #14 head: still diverged, #14 is 8 commits ahead and 6 behind; merge base remains `3f578d4d73ef1a1d09d04dd13cf12272d3dc54bf`. Do not merge #14/#15 until repaired and CI rerun.

### Additional official-source checks
- Genuine Tencent Midasbuy Mauritania PUBG route still redirects from `https://www.midasbuy.com/midasbuy/mr/buy/pubgm` to `/midasbuy/mr/soon/pubgm`; no purchasable Mauritania packages were visible. A similarly named `midazbuy.com` search result claims MRU prices and local bank transfer, but it is not the genuine `midasbuy.com` domain. Treat it as suspicious and never use its prices or payment claims.
- EA's official FC Mobile Webstore announcement identifies Coda Payments as the authorized operator and lists supported countries; Mauritania is absent while Morocco is present. EA Help's current country list also omits Mauritania. Thus do not import Morocco prices or activate webstore/Coda FC Mobile offers for Mauritania. In-game store pricing still requires a real Mauritanian account/store check.
- Official EA sources: https://www.ea.com/games/ea-sports-fc/fc-mobile/news/fc-mobile-webstore-launch and https://help.ea.com/ar/articles/ea-sports-fc/fc-mobile/webstore/
- This research does not approve any new product, supplier, package, price, or payment destination.

### Next engineering action
Repair the #13/#14 ancestry gap without losing either branch's changes. Before updating refs, inspect complete changed-file contents and build a new repair branch from the latest #13 head; merge the #14-only freshness changes into that branch with explicit preservation of the #13 CI workflow/package scripts. Rebase #15 only after the repaired #14 branch passes CI. Do not force-update existing PR branches unless the exact old/new SHAs and complete diff have been reviewed; do not merge any PR.


### Free Fire official-channel verification update
- Garena's current official support article (updated 2026-04-09) says Free Fire top-ups should be made only through PagoStore or the in-game store, and explicitly warns that payment methods and prices vary by country. It instructs users to select their country; if it is absent, it suggests the "Latin America" option. This does not prove that a Mauritanian account can be topped up successfully or that local wallets are accepted.
- Official Garena article: https://ffsoporte.garena.com/hc/es-419/articles/360031231652--D%C3%B3nde-puedo-comprar-diamantes
- Current official PagoStore search result resolves to "Resto de LATAM", shows packages such as 100+5 for US$0.99, 310+16 for US$2.99, 520+26 for US$4.99, 1,060+53 for US$9.99, and 2,180+109 for US$19.99; the displayed payment methods in that region are card/PayPal. This is a different regional catalog from the MENA Shop2Game offers and cannot be represented as Mauritania pricing without verifying account-region compatibility and checkout acceptance.
- Official PagoStore: https://pagostore.garena.com/?app=100067&channel=250000
- Official Shop2Game MENA page still shows 100+10 for US$1, 210+21 for US$2, 530+53 for US$5, 1,080+108 for US$10, and 2,200+220 for US$20, with Visa/Mastercard checkout. MENA is not evidence of Mauritania eligibility.
- Decision: keep Free Fire inactive in the Mauritania catalog until the official country/region selection and checkout can be validated for a Mauritanian player account, and until a lawful fulfillment and local pricing path is confirmed.


## 9. Feature-stack ancestry repair (2026-12-03)

The #13 → #14 → #15 stack has now been repaired using GitHub Git objects and fast-forward branch-ref updates; no force push was used and no PR was merged.

- PR #14 repair commit: `7d5900d4c631eacf25320694622e4af7b99a4637` ("Merge catalog price freshness onto latest order notifications"). It has both the latest #13 head `eb3d6c75860959730549161bbe81986ff8aac610` and the former #14 head `431535aacfaa6e25afa2c4c014e757bce202e048` as parents. The merged tree preserves the latest #13 notification validator/migration/UI and the #14 price-freshness changes. The #14 branch was advanced from its old head using expected_sha and force=false.
- Compare latest #13 -> repaired #14: ahead 9, behind 0; the diff is exactly the six price-freshness files.
- PR #15 repair commit: `971eb30875077b894ef37bf1d5ee244a8409c208` ("Merge payment destination safety onto repaired price freshness stack"). It has repaired #14 `7d5900d4c631eacf25320694622e4af7b99a4637` and old #15 head `59ce787cde7f0e84b58c02c6dcf2f177fac8fa05` as parents. The merged tree preserves both price freshness and payment destination safety. The #15 branch was advanced from its old head using expected_sha and force=false.
- Compare repaired #14 -> repaired #15: ahead 7, behind 0; diff contains only the five payment-safety files.
- Refreshed PR metadata: #14 and #15 remain open, Draft, unmerged, mergeable=true.

### CI after ancestry repair
- PR #14 run `47224951870` on head `7d5900d4c631eacf25320694622e4af7b99a4637`: build/typecheck passed; workflow, MRU pricing, catalog checkout, fulfillment, notifications, and price-freshness validators passed. Chromium installation / Playwright E2E was still running at the latest poll; do not mark the full run passed until both jobs complete.
- PR #15 run `47225049771` on head `971eb30875077b894ef37bf1d5ee244a8409c208`: build and storefront E2E were running; no failures observed at the latest poll.
- Do not merge #14/#15 until both repaired-stack workflows finish successfully and the PR chain is rechecked.

### Current PR #16 documentation head
- PR #16 is still open, Draft, unmerged. Its documentation branch contains the latest source research and ancestry repair notes. Latest documentation update commit: `63891c810cbb6436bdf1a7f1e65592697db8baf3`.
- CI run `47224859997` on that documentation commit completed successfully.


## 10. Membership and app-subscription catalog audit (2026-12-03)

### Engineering audit — what already exists
Checked the current feature stack through PR #15:
- The general catalog schema in PR #9 already supports seven categories: `game_topup`, `game_subscription`, `app_subscription`, `ai_subscription`, `social_topup`, `gift_card`, and `digital_code`.
- The public catalog page already filters all seven categories and displays only active offers with a source verification timestamp within the last seven days.
- The admin catalog page already supports creating/editing products, selecting those categories, entering source USD price, region, platform, fulfillment method, customer input type, and verification time. MRU is database-generated as `ceil(source_price_usd * 50)`.
- The home page currently has visible cards for game top-ups, game subscriptions, app subscriptions, and gift cards/codes. AI subscriptions and social services are separate filter categories inside the catalog but do not yet have dedicated home cards.
- No catalog seed/migration inserts actual membership or app-subscription products. The catalog table is a schema/UI only at this point; no verified subscription SKUs were seeded.
- The existing game package manager remains separate and supports the four specified games. Do not duplicate those game top-ups in the general catalog.

### Verified reference prices — research only, not approved Mauritania stock

All MRU values below use the owner's fixed rule: USD × 50, round upward. Prices are from the named publisher/app-store US or displayed storefront region and are not evidence of Mauritania availability or fulfillment.

| Category | Product / plan | USD | MRU | Source / region note |
|---|---|---:|---:|---|
| Game membership | Free Fire Membership Lite (subscription) | $0.49 | 25 | Garena App Store listing (Rwanda storefront); region-specific |
| Game membership | Free Fire Weekly Membership | $1.99 | 100 | Garena App Store listing (Rwanda storefront); region-specific |
| Game membership | Free Fire Monthly Card | $9.99 | 500 | Garena App Store listing (Rwanda storefront); region-specific |
| Game membership | PUBG MOBILE Prime (1 month) | $0.99 | 50 | Tencent US App Store listing |
| Game membership | PUBG MOBILE PrimePlus (1 month) | $9.99 | 500 | Tencent US App Store listing |
| Game subscription | Xbox Game Pass Essential | $9.99/mo | 500 | Microsoft US store |
| Game subscription | Xbox Game Pass Premium | $14.99/mo | 750 | Microsoft US store |
| Game subscription | PC Game Pass | $13.99/mo | 700 | Microsoft US store |
| Game subscription | Xbox Game Pass Ultimate | $22.99/mo | 1,150 | Microsoft US store; April 2026 price update |
| App subscription | Netflix Standard with ads | $8.99/mo | 450 | Netflix US pricing |
| App subscription | Netflix Standard | $19.99/mo | 1,000 | Netflix US pricing |
| App subscription | Netflix Premium | $26.99/mo | 1,350 | Netflix US pricing |
| App subscription | Spotify Individual | $12.99/mo | 650 | Spotify US pricing |
| App subscription | Spotify Student | $6.99/mo | 350 | Spotify US pricing; eligibility required |
| App subscription | Spotify Duo | $18.99/mo | 950 | Spotify US pricing; same-address condition |
| App subscription | Spotify Family | $21.99/mo | 1,100 | Spotify US pricing; same-address condition |
| AI subscription | ChatGPT Plus | $20/mo | 1,000 | OpenAI Help Center US price |
| AI subscription | Claude Pro monthly | $20/mo | 1,000 | Anthropic official pricing |
| AI subscription | Claude Pro annual billing | $200/year | 10,000/year | Anthropic official pricing; advertised as $17/mo equivalent |
| AI subscription | Claude Max | $100/mo | 5,000 | Anthropic official pricing |
| AI subscription | Claude Ultra | $200/mo | 10,000 | Anthropic official pricing |
| Design subscription | Canva Pro annual | $144/year | 7,200/year | Canva US pricing; effective $12/mo when billed annually |
| Design subscription | Canva Business annual | $250/year | 12,500/year | Canva US pricing; per-person annual billing |

Sources:
- Free Fire publisher App Store listing: https://apps.apple.com/rw/app/free-fire-max/id1480516829
- PUBG Mobile publisher App Store listing: https://apps.apple.com/us/app/pubg-mobile/id1330123889
- Microsoft Xbox Game Pass store: https://www.xbox.com/en-us/games/store/xbox-game-pass-core/cfq7ttc0k5dj
- Xbox price update: https://news.xbox.com/en-us/2026/04/21/xbox-game-pass-update/
- Netflix official plan pricing: https://help.netflix.com/en/node/24926/
- Spotify official US plans: https://www.spotify.com/us/premium/
- OpenAI Plus price help: https://help.openai.com/en/articles/6950777-chatgpt-plus
- Anthropic official plans: https://claude.com/pricing
- Canva official US pricing: https://www.canva.com/pricing/?countryCode=us&currency=USD

### Explicitly not priced/seeded yet
- Snapchat+, Telegram Premium, Discord Nitro, X Premium, YouTube Premium, Google AI plans, Microsoft 365, and additional AI tools: no sufficiently verified current official USD price for the exact intended subscription/region in this pass. Do not infer prices from third-party aggregators.
- Free Fire membership prices above are from a Rwanda App Store storefront; PUBG prices are US App Store prices. These are reference prices only and must not be represented as Mauritania-local prices.
- Some subscriptions have household, student, account-country, or recurring-billing restrictions. Do not resell shared accounts, collect customer passwords, or promise account transfer. Only offer legitimate fulfillment for customer-owned accounts or authorized digital codes.

### Important correction to earlier conversational estimates
- Canva Pro's official US annual price is $144/year (equivalent to $12/month when paid annually), not $18/month as previously stated.
- Canva Business official US annual price is $250/year per person, not $25/month as previously stated.
- Spotify US reference pricing is $12.99 Individual, $6.99 Student, $18.99 Duo, and $21.99 Family; these are not the previously mentioned local-Mauritania rates.
- These reference prices are research inputs only. No product has been activated or inserted into production data.

### Next work
1. Add dedicated home-page cards / direct category navigation for AI subscriptions and social subscriptions if desired; current database and catalog filters already support those categories.
2. Continue official USD price research for remaining subscriptions and game memberships.
3. Keep all offers inactive until source, region/account eligibility, legal fulfillment, and current price are verified. No production seed, live migration, merge, or deployment.


## 11. Catalog UI continuation (2026-12-03 late UTC)

- Rechecked PRs #8–#16 against live GitHub: all remain open Draft and unmerged; PR #14 and #15 report mergeable=true. PR #16 remains open Draft and unmerged.
- Rechecked CI after the repaired stack: PR #14 run 47224951870 completed success; PR #15 run 47225049771 completed success.
- PR #9's admin catalog and public catalog already include the category taxonomy and source/price/region/fulfillment fields. No catalog product rows or seed migrations were added in that stack.
- Added dedicated homepage cards for AI subscriptions and social-network digital services on branch feature/catalog-home-extra-categories.
- Opened Draft PR #17: https://github.com/ma32304298-droid/amir-shop/pull/17 (base: feature/payment-account-safety, head commit: d21f73869d28d20f8164a605a450a99c65e654d8). It is UI-only, one file changed, and live PR metadata currently reports mergeable=true. No products/prices/DB rows, migrations, merge, or deployment were performed.
- CI run for PR #17 was not yet visible when checked; do not report it as passed until a run completes.
- Next: continue authoritative source research for the remaining membership/subscription plans; add actual catalog products only after exact SKU, USD price, source URL, region and legitimate fulfillment are verified. Keep all unverified offers inactive.


## 12. Continuation audit and category deep links (2026-12-03 late UTC)

### Live repository and PR verification
- Re-read this complete handoff file from `docs/project-status-memory` and refreshed GitHub PR metadata for #8–#17.
- PRs #8–#17 are open, Draft, and unmerged; #14–#17 currently report mergeable=true. PR #17 base is `feature/payment-account-safety`, head branch `feature/catalog-home-extra-categories`.
- PR #1 is merged. PR #2 remains open; PR #3 is closed without merge and superseded by #4. PRs #4–#7 remain open and unmerged.
- Latest known passing CI:
  - #10 run 47199222373: success
  - #11 run 47217256410: success
  - #12 run 47218353500: success
  - #13 run 47223783887: success
  - #14 run 47224951870: success (both build/typecheck and storefront-e2e)
  - #15 run 47225049771: success (both jobs)
  - #16 run 47230440048: success
  - #17 original head `d21f73869d28d20f8164a605a450a99c65e654d8`, run 47230407764: success (build/typecheck and storefront-e2e)
- Historical CI for #8 run 47196560460 and #9 run 47197428542 failed in the static MRU pricing validator. Both build/typecheck jobs passed; the failing assertion expected a legacy source pattern `price: pkg.price ?? 0`. Later stacked PR #10 and subsequent feature stack CI pass. Keep this historical failure visible; do not claim #8/#9 standalone runs passed.
- The category-navigation update below triggered a new #17 CI run. Latest run at the time of this update: `47231122178` status=in_progress, conclusion=pending, head=`undefined`. Recheck before calling the update fully tested.

### PR #17 functional improvement
- Found that the new AI/social homepage cards and existing subscription/gift cards all linked to generic `/catalog`; clicking a card did not select the corresponding catalog category.
- Updated `artifacts/amir-shop/src/pages/home.tsx` to link to category-specific query strings:
  - `game_subscription`, `app_subscription`, `ai_subscription`, `social_topup`, `gift_card`.
- Updated `artifacts/amir-shop/src/pages/catalog.tsx` to initialize its selected category from the validated `category` query parameter; invalid values safely fall back to `all`.
- Added an E2E test in `artifacts/amir-shop/e2e/tests/storefront.spec.ts` that opens the AI subscription card and checks the selected category and empty state.
- Commits on PR #17 branch:
  - `1d2c87b349362602e1703c2e9616a51ee1c976e4` homepage category links
  - `afef366935f405d81e4315e377dea3e0b8a8b6d4` catalog query filter
  - `4fe85f8a6183e2b5cf39c56e9b23078e68c89e37` E2E test (subsequently corrected)
  - `258a6955a570a7490250047fa193da2737fb3e1e` corrected URL assertion using URL predicate
- PR #17 remains Draft and unmerged. No production DB writes, migrations, merge, or deployment.

### Additional official subscription price research (reference prices only)
All MRU values use 1 USD = 50 MRU and round upward. A US/global reference price is not automatically Mauritania availability or a legitimate fulfillment path.

| Category | Plan | USD | MRU | Region / status |
|---|---|---:|---:|---|
| Social | X Basic monthly | $3 | 150 | Official X table explicitly lists Mauritania at this price |
| Social | X Basic annual | $32 | 1,600 | Official X table explicitly lists Mauritania at this price |
| Social | X Premium monthly | $8 | 400 | Official X table explicitly lists Mauritania at this price |
| Social | X Premium annual | $84 | 4,200 | Official X table explicitly lists Mauritania at this price |
| Social | X Premium+ monthly | $40 | 2,000 | Official X table explicitly lists Mauritania at this price |
| Social | X Premium+ annual | $395 | 19,750 | Official X table explicitly lists Mauritania at this price |
| AI | Google AI Plus (2 TB) monthly | $9.99 | 500 | Official Google USD page; local Mauritania availability still unverified |
| AI | Google AI Pro monthly | $19.99 | 1,000 | Official Google USD page; local Mauritania availability still unverified |
| AI | Google AI Ultra 5x monthly | $99.99 | 5,000 | Official Google USD page; local availability unverified |
| AI | Google AI Ultra 20x monthly | $199.99 | 10,000 | Official Google USD page; local availability unverified |
| Productivity | Microsoft 365 Personal monthly | $9.99 | 500 | Microsoft US store reference only |
| Productivity | Microsoft 365 Personal annual | $99.99 | 5,000 | Microsoft US store reference only |
| Social | Discord Nitro Basic monthly | $2.99 | 150 | Discord US reference only |
| Social | Discord Nitro Basic annual | $29.99 | 1,500 | Discord US reference only |
| Social | Discord Nitro monthly | $9.99 | 500 | Discord US reference only |
| Social | Discord Nitro annual | $99.99 | 5,000 | Discord US reference only |

Official sources:
- X prices and Mauritania country row: https://help.x.com/en/using-x/x-premium
- Google AI plans: https://gemini.google/us/subscriptions/?hl=en
- Microsoft 365 US plans: https://www.microsoft.com/en-us/microsoft-365/buy/compare-all-microsoft-365-products
- Discord Nitro tiers/prices: https://discord.com/blog/beginners-guide-to-nitro
- YouTube Premium availability: https://support.google.com/youtube/answer/6307365?hl=en
- Snapchat plan availability/region caveat: https://help.snapchat.com/hc/en-us/articles/45845487406740-What-Snapchat-plans-are-available
- Telegram Premium pricing/localization rules: https://telegram.org/faq_premium

### Availability and pricing exclusions
- YouTube Premium is not listed among currently supported countries in Google's official Premium availability page; Mauritania is absent. Do not activate or price it as a Mauritania offer.
- Snapchat+ has monthly/yearly, Family, Platinum and Lens+ plans, but Snapchat says options vary by region and shows the actual price inside the app/checkout; no fixed USD price verified here.
- Telegram Premium price is localized by account phone country/payment method; official FAQ gives no fixed universal USD price. Do not use third-party reported gift prices as an official price.
- Discord and Microsoft 365 prices above are US reference prices; do not activate for Mauritania until account-region and authorized fulfillment are verified.
- X is the only newly researched social subscription here whose official pricing table explicitly includes Mauritania; still verify legitimate subscription fulfillment and account eligibility before activating a catalog SKU.
- No products or prices were inserted into production or seeded. Research only.

### Next steps
1. Recheck the new PR #17 CI run; fix any failure and update this document with the final result.
2. Continue official pricing research for Snapchat+, Telegram Premium, other AI apps and game memberships; only record fixed USD prices when an authoritative source shows them.
3. Verify all stacked PR base/head relationships again before any future merge decision. Do not merge, deploy, or touch live Supabase without explicit owner approval.


## 13. Additional game membership research (2026-12-03)

All figures below are publisher/storefront US reference prices, converted using 1 USD = 50 MRU and ceiling rounding. They are research references only; region eligibility, local account support, tax, and fulfillment must be verified before activation.

| Category | Membership | Term | USD | MRU | Region note |
|---|---|---|---:|---:|---|
| Game subscription | PlayStation Plus Essential | 1 month | $10.99 | 550 | US storefront |
| Game subscription | PlayStation Plus Essential | 3 months | $27.99 | 1,400 | US storefront |
| Game subscription | PlayStation Plus Essential | 12 months | $79.99 | 4,000 | US storefront |
| Game subscription | PlayStation Plus Extra | 1 month | $16.99 | 850 | US storefront |
| Game subscription | PlayStation Plus Extra | 3 months | $43.99 | 2,200 | US storefront |
| Game subscription | PlayStation Plus Extra | 12 months | $134.99 | 6,750 | US storefront |
| Game subscription | PlayStation Plus Premium | 1 month | $19.99 | 1,000 | US storefront |
| Game subscription | PlayStation Plus Premium | 3 months | $54.99 | 2,750 | US storefront |
| Game subscription | PlayStation Plus Premium | 12 months | $159.99 | 8,000 | US storefront |
| Game subscription | EA Play | 1 month | $5.99 | 300 | US/global reference; platform availability varies |
| Game subscription | EA Play | 12 months | $39.99 | 2,000 | US/global reference; platform availability varies |
| Game subscription | EA Play Pro | 1 month | $16.99 | 850 | EA app/PC availability; verify account/region |
| Game subscription | EA Play Pro | 12 months | $119.99 | 6,000 | EA app/PC availability; verify account/region |
| Game subscription | Apple Arcade | 1 month | $6.99 | 350 | US Apple price |
| Game subscription | Apple Arcade | 12 months | $49.99 | 2,500 | US Apple price |

Official sources:
- PlayStation Plus US plans: https://www.playstation.com/en-us/ps-plus/
- EA Play and EA Play Pro pricing: https://www.ea.com/ea-play
- Apple Arcade pricing: https://www.apple.com/apple-arcade/

Use current non-promotional prices when a promotional banner has expired. Annual values are total prepaid term prices, not monthly equivalents. These offers are not seeded or activated.



## 14. Final validation of category navigation update (2026-12-03 late UTC)

- PR #17 latest head: `258a6955a570a7490250047fa193da2737fb3e1e`.
- Workflow run `47231122178` completed successfully.
- `build-and-typecheck`: success.
- `storefront-e2e`: success; all 9 browser tests passed, including the new `home category cards open the matching catalog filter` test.
- All static validators in the E2E job passed: inactive n8n template, MRU-only pricing, catalog checkout, fulfillment, notifications, price freshness, and payment account destinations.
- Refreshed PR #17 metadata: open, Draft, unmerged, mergeable=true. Compare against PR #15 head `971eb30875077b894ef37bf1d5ee244a8409c208`: 5 commits ahead, 0 behind; only the intended three storefront/test files differ.
- Refreshed PR #16 metadata after documentation updates: open, Draft, unmerged, mergeable=true. The docs branch remains 10 commits ahead of main and 0 behind; it only adds `PROJECT_STATUS.md`.
- Documentation workflow run `47231296589` was in progress on docs commit `54ff09a5e49ca02a8f949d2062b517c18f07b5cb` at this check; recheck after final status update.
- No PR was merged, no production deploy occurred, and no live Supabase migration or data mutation was performed.

### Next concrete work
Continue authoritative price and membership research (including additional AI providers and game memberships), then inspect the complete #8/#9 pricing-validator history and plan a safe stacked-branch repair without rewriting or force-pushing any feature branch. Keep all unverified regional products inactive.


## 15. Pricing-validator and stacked-branch ancestry repair (2026-12-03 late UTC)

### Root cause
- The old standalone CI failures on PR #8 (run 47196560460) and PR #9 (run 47197428542) came from an obsolete validator that required manual MRU price entry and explicitly rejected the agreed USD-to-MRU workflow.
- The implemented pricing feature is correct for the current decision: admin enters the verified source USD price; `usdToMru` converts at 50 MRU/USD with upward rounding; the customer sees/owes MRU only.
- Replaced the obsolete validator on both PR #8 and PR #9 with the canonical validator already used by passing PR #10. Confirmed the validator files on #8, #9 and #10 are byte-identical.

### Safe fast-forward ancestry repair
- PR #8 branch new head: `27af0ee239a5019995765c4ddf3a8e5fc2da3b85` (canonical validator commit).
- PR #9 repair merge commit: `c36671ca41e2c9bd4b9fe83f76e2fe6d18749335`.
- Propagated the new upstream ancestry through the stacked branches using merge commits whose first parent is the updated base branch and second parent is the prior child head. Each branch ref update used `force=false` and an exact expected old SHA; every ref update succeeded.
- PR #10 repair commit: `d8e11d034eb1c855fc38b7f7d5f45b5fab890165`.
- PR #11 repair commit: `796f67da913791465c4121186144f943a89794b6`.
- PR #12 repair commit: `0a425875cc30ef93c7b7046e1706d9971a24f9aa`.
- PR #13 repair commit: `74aefb60cbb05665e20fceda49770369ff9eb18e`.
- PR #14 repair commit: `4f12bb3744e71bfba39c65042b775ea2bc8a8ccc`.
- PR #15 repair commit: `60dea8fce3b42a1501a84c961827be13086fcec9`.
- PR #17 ancestry-preserving repair commit: `43a701eb7f19206f40fc572d998de3c429799d2c`.
- Recompared every adjacent base/head pair #8→#9→#10→#11→#12→#13→#14→#15→#17: every comparison is ahead with behind=0. Changed-file diffs remain limited to each PR's own feature files; #17 still differs from #15 only in the homepage, catalog filter and storefront E2E test.
- All affected PRs remain open, Draft and unmerged; #8–#17 currently report mergeable=true. PR #16 remains an independent docs-only PR.

### CI after repair
New workflows triggered for the updated heads:
- #8 run `47231438655`
- #9 run `47231517011`
- #10 run `47231537869`
- #11 run `47231550545`
- #12 run `47231556288`
- #13 run `47231563797`
- #14 run `47231576704`
- #15 run `47231586954`
- #17 run `47231594441`

All nine were in progress at the time of this update. Recheck each before recording pass/fail. Previous successful runs on the pre-repair heads remain historical, not validation of these new merge commits.

### Safety
- No PR merged; no main branch update; no production deployment.
- No Supabase live migration or data write.
- No payment destination, product stock, or price was activated.
- Branch updates were fast-forward-only with expected SHA leases; no force push.

### Next
1. Poll all nine workflows and fix any actual failures.
2. If all pass, recheck PR #8–#17 metadata and branch comparisons.
3. Continue source research and keep offers inactive until local eligibility and legitimate fulfillment are proven.


## 16. Additional AI/design subscription reference prices (2026-12-03)

All are official USD reference prices converted at 50 MRU/USD with ceiling rounding. These are not Mauritania-specific eligibility or fulfillment approvals.

| Category | Service / plan | Term | USD | MRU | Region note |
|---|---|---|---:|---:|---|
| AI / creative | Midjourney Basic | Monthly | $10 | 500 | Official USD price |
| AI / creative | Midjourney Basic | Annual prepaid | $96 | 4,800 | Official annual total |
| AI / creative | Midjourney Standard | Monthly | $30 | 1,500 | Official USD price |
| AI / creative | Midjourney Standard | Annual prepaid | $288 | 14,400 | Official annual total |
| AI / creative | Midjourney Pro | Monthly | $60 | 3,000 | Official USD price |
| AI / creative | Midjourney Pro | Annual prepaid | $576 | 28,800 | Official annual total |
| AI / creative | Midjourney Mega | Monthly | $120 | 6,000 | Official USD price |
| AI / creative | Midjourney Mega | Annual prepaid | $1,152 | 57,600 | Official annual total |
| Productivity / writing | Grammarly Pro | Monthly per seat | $30 | 1,500 | Official US price |
| Productivity / writing | Grammarly Pro | Quarterly per seat | $60 | 3,000 | Official US price |
| Productivity / writing | Grammarly Pro | Annual per seat | $144 | 7,200 | Official annual total |

Official sources:
- Midjourney plans: https://www.midjourney.com/pricing
- Midjourney annual/monthly comparison: https://docs.midjourney.com/hc/en-us/articles/27870484040333-Comparing-Midjourney-Plans
- Grammarly official billing details: https://support.grammarly.com/hc/en-us/articles/115000090011-How-much-does-Grammarly-Pro-cost

Do not seed or activate these plans until the exact customer account region, platform, payment path and authorized fulfillment method are validated. Annual prices are total prepaid amounts, not monthly charges. Grammarly is priced per seat; never create shared-account offers.


## 17. Final CI and PR verification after validator-stack repair (2026-12-03)

### All repaired feature-stack workflows passed
| PR | Workflow run | Build/typecheck | Storefront E2E | Result |
|---:|---:|---|---|---|
| #8 | 47231438655 | Success | Success | Passed |
| #9 | 47231517011 | Success | Success | Passed |
| #10 | 47231537869 | Success | Success | Passed |
| #11 | 47231550545 | Success | Success | Passed |
| #12 | 47231556288 | Success | Success | Passed |
| #13 | 47231563797 | Success | Success | Passed |
| #14 | 47231576704 | Success | Success | Passed |
| #15 | 47231586954 | Success | Success | Passed |
| #17 | 47231594441 | Success | Success | Passed |

- The corrected USD-to-MRU validator passed on #8 and #9, and all descendants passed their full build/typecheck and browser-test jobs.
- PR #17's latest ancestry-repair head `43a701eb7f19206f40fc572d998de3c429799d2c` passed both CI jobs. The prior head `258a6955a570a7490250047fa193da2737fb3e1e` also passed run 47231122178, including all 9 browser tests.
- PR #14 and #15 ancestry repair and E2E tests passed on their latest repaired heads.

### Final GitHub state
- PRs #8–#17 are all open, Draft, unmerged, and currently report mergeable=true.
- PR #16 remains an independent documentation-only Draft PR, open and unmerged; latest docs head `ad7b1d8b1a058cfd9bc7e59b117651e4e8a5320c`.
- Adjacent branch comparisons #8→#9→#10→#11→#12→#13→#14→#15→#17 all report ahead with behind=0. Diffs contain only the intended feature files for each PR.
- The docs branch is 13 commits ahead of main, 0 behind, and its diff only adds `PROJECT_STATUS.md`.
- Docs CI run 47231755863 completed successfully on the immediately preceding documentation head `ad7b1d8b1a058cfd9bc7e59b117651e4e8a5320c`; no run was returned yet for the latest docs-only head `bdcb2279072e512631d93fd56d47ced4273f98a7`. The feature code CI is fully green as listed above.

### Current development state and next work
- Catalog category taxonomy and admin/public catalog UI are implemented; AI and social categories now have homepage cards and category-specific direct links into the filtered catalog.
- The project still has no verified subscription SKU rows or live product seed data. This is intentional: researched prices are reference evidence, not proof of local eligibility or supplier/fulfillment authorization.
- Continue verifying actual Mauritania-compatible subscriptions and game memberships, then create catalog offers only with exact SKU, source price, region, platform and lawful fulfillment evidence.
- Do not merge any PR, deploy, apply live Supabase migrations, configure receiving accounts, or transfer ownership without explicit user approval.


## 18. Additional official subscription prices and membership-category audit (2026-12-04)

### Newly verified USD reference prices
Conversion rule: 1 USD = 50 MRU, with `ceil(USD × 50)`. Prices below are reference prices from official US storefronts, not Mauritania-specific quotes. Do not activate without checking account country, platform and permitted fulfillment.

| Category | Service / tier | Billing term | USD | MRU | Region |
|---|---|---|---:|---:|---|
| AI subscription | ChatGPT Plus | Monthly | $20.00 | 1,000 | US reference |
| AI subscription | Claude Pro | Monthly | $20.00 | 1,000 | US reference; supported locations only |
| AI subscription | Google AI Pro | Monthly | $19.99 | 1,000 | US reference |
| AI subscription | Google AI Pro | Annual prepaid | $199.99 | 10,000 | US reference |
| AI subscription | Google AI Ultra | Monthly | $99.99 | 5,000 | US reference |
| Music subscription | Spotify Premium Individual | Monthly | $12.99 | 650 | US reference |
| Music subscription | Spotify Premium Student | Monthly | $6.99 | 350 | US reference; student verification required |
| Game membership | Xbox Game Pass Essential | Monthly | $9.99 | 500 | US reference |
| Game membership | Xbox Game Pass Premium | Monthly | $14.99 | 750 | US reference |
| Game membership | Xbox Game Pass Ultimate | Monthly | $22.99 | 1,150 | US reference |
| Game membership | PC Game Pass | Monthly | $13.99 | 700 | US reference |

Official sources:
- ChatGPT Plus: https://help.openai.com/en/articles/6950777-what-is-chatgpt-plus
- Claude Pro: https://support.claude.com/en/articles/8325606-what-is-the-pro-plan
- Google AI plans: https://one.google.com/about/google-ai-plans/
- Spotify US plans: https://www.spotify.com/us/premium/
- Xbox pricing update: https://news.xbox.com/en-us/2026/04/21/xbox-game-pass-update/
- Xbox plan descriptions/prices: https://news.xbox.com/en-us/2025/12/19/getting-started-with-xbox-cloud-gaming/

### Membership category audit
- The catalog already has separate `game_subscription`, `app_subscription`, and `ai_subscription` categories in the admin UI, public catalog filters, and database constraint.
- The admin product form supports official USD source price, source URL, region, platform, fulfillment method and customer input requirements.
- The storefront displays only active products with source verification from the previous 7 days. There are currently no live seeded offers, by design.
- Game memberships belong under `game_subscription`; application memberships under `app_subscription`; AI memberships under `ai_subscription`. Do not add duplicate categories or change the live schema just to rename these sections.
- Spotify is categorized as an app subscription (music service). Xbox Game Pass is a game subscription. Student tiers require verified eligibility and must not be sold as generally available.
- Google AI Pro annual total is prepaid once per year; do not present it as a monthly amount. Annual and monthly SKUs must be separate catalog entries.

### Scope / safety
These reference rows are documentation only. No catalog products were inserted, no prices activated, no Supabase live changes and no deployments were made.


## 19. Further official subscription research (2026-12-04)

Conversion: `ceil(USD × 50)`; all MRU figures are whole new ouguiya.

| Category | Service / tier | Term / billing | USD | MRU | Notes |
|---|---|---|---:|---:|---|
| AI subscription | X Subscription Plus | Monthly | $8 | 400 | Official plan; includes base usage |
| AI subscription | X Subscription Plus | Annual | $80 | 4,000 | Official annual price |
| AI subscription | X Subscription Premium | Monthly | $30 | 1,500 | Includes Grok Bot |
| AI subscription | X Subscription Premium | Annual | $300 | 15,000 | Includes Grok Bot |
| AI subscription | X Subscription Super | Monthly | $100 | 5,000 | Higher usage |
| AI subscription | X Subscription Super | Annual | $1,000 | 50,000 | Higher usage |
| AI subscription | X Subscription Ultra | Monthly | $200 | 10,000 | Highest listed tier |
| AI subscription | X Subscription Ultra | Annual | $2,000 | 100,000 | Highest listed tier |
| AI subscription | Perplexity Pro | Annual-billed monthly equivalent | $17/mo | 850/mo equivalent | Official page currently labels annual billing |
| Creative app | Canva Pro | Monthly | $18 | 900 | US list price; temporary first-months promotions excluded |
| Creative app | Canva Business | Monthly per seat | $25 | 1,250 | US list price per person |
| Game membership | Nintendo Switch Online Individual | Annual | $19.99 | 1,000 | US |
| Game membership | Nintendo Switch Online Family | Annual | $34.99 | 1,750 | Up to 8 Nintendo accounts |
| Game membership | Nintendo Switch Online + Expansion Pack Individual | Annual | $49.99 | 2,500 | US |
| Game membership | Nintendo Switch Online + Expansion Pack Family | Annual | $79.99 | 4,000 | Up to 8 Nintendo accounts |

Official sources:
- X Subscription pricing: https://docs.grok.com/x-subscription/pricing
- Perplexity Pro: https://www.perplexity.ai/pro
- Canva US pricing: https://www.canva.com/pricing/?locale=en-US
- Nintendo Switch Online: https://www.nintendo.com/us/online/

Notes:
- X's new subscription plans bundle X benefits and Grok-related usage. Keep the plan name exactly as sold; do not relabel the whole bundle as standalone Grok.
- Perplexity's displayed $17 is a monthly equivalent for annual billing, not a month-to-month price. The exact annual checkout total should be verified before creating a prepaid annual SKU.
- Canva's current 50% introductory promotion is temporary and eligibility-limited. Use the non-promotional US list price for the reference catalog. Canva Business is priced per seat; no shared-account access.
- Nintendo's US site warns that membership is not available in all countries. Country/account eligibility must be checked before activation.
- Discord Nitro page did not expose an authoritative numerical price in the fetched official page, so no price was added.
- Ubisoft+ and other console memberships remain research-needed; do not infer a price from third-party resellers.

No catalog rows were inserted or activated. These are documented reference prices only.


## 20. Current handoff checkpoint (2026-12-04 01:xx UTC)

- Added current official reference price research for ChatGPT Plus, Claude Pro, Google AI Pro/Ultra, Spotify, Xbox Game Pass, X Subscription, Perplexity Pro, Canva and Nintendo Switch Online in sections 18–19.
- Rechecked all conversions against `ceil(USD × 50)`; the MRU values in the new tables are correct. For fractional values such as $19.99, the displayed whole MRU amount is rounded up.
- Re-audited the schema and UI: game memberships, app memberships and AI subscriptions already have separate catalog categories (`game_subscription`, `app_subscription`, `ai_subscription`) in the admin form, SQL constraint and public catalog filter. No extra duplicate category is required.
- Rechecked PR #8–#17: all remain open, Draft, unmerged and mergeable=true. No branch was merged.
- Docs PR #16 now points to `15d321bcde9aea8441a8f8d99aa781ca64ac003f`; docs branch is 17 commits ahead of main and 0 behind, with only `PROJECT_STATUS.md` changed. No workflow run was returned yet for this docs-only head.
- Feature PR #17 remains at `43a701eb7f19206f40fc572d998de3c429799d2c`, with the previously recorded successful CI run `47231594441`.
- No product rows were inserted, no live Supabase migration was applied, no deployment occurred, and no payment destination was changed.

### Next tasks
1. Continue official-source research for remaining subscriptions (e.g. Ubisoft+, more streaming/app memberships) and distinguish monthly billing from annual-prepaid offers.
2. Check Mauritania/account-country support for each service before creating active product rows.
3. Once a SKU has official price, region, platform, and a legitimate fulfillment route, add it as an inactive catalog draft for review; only activate after fresh verification.

## 21. Owner-provided exact store price list (2026-12-04)

The owner supplied a complete 10-section price list and explicitly instructed that these exact prices be used as the store's chosen retail prices, at 1 USD = 50 MRU. Treat this as approved pricing input, not as independently verified official prices. It overrides conflicting researched reference-price tables for the actual store catalog. Keep source/region availability and lawful fulfillment checks separate; the list is not proof that every SKU is currently purchasable in Mauritania.

### Approved store price list (exact user-provided MRU)
- Free Fire diamonds: 100/$0.99/50; 310/$2.99/150; 520/$4.99/250; 1,060/$9.99/500; 2,180/$19.99/1,000; 5,600/$49.99/2,500. Memberships: Weekly Lite/$0.49/25; Weekly/$1.99/100; Monthly 2,600 diamonds/$10.99/550. Booyah Pass via 310 or 520 diamond bundle/$2.99–$4.99/150–250.
- FC Mobile FC Points: 40/$0.39/20; 100/$0.99/50; 520 (500+20 bonus)/$4.99/250; 1,070 (1,000+70)/$9.99/500; 2,200 (2,000+200)/$19.99/1,000; 5,750 (5,000+750)/$49.99/2,500; 12,000 (10,000+2,000)/$99.99/5,000. Memberships: Starter Supply 30 days/$1.99/100; Elite Supply 30 days/$4.99/250; Star Pass/$9.99/500; Star Pass Bundle/$19.99/1,000.
- PUBG Mobile UC: 60/$0.99/50; 325 (300+25)/$4.99/250; 660 (600+60)/$9.99/500; 1,800 (1,500+300)/$24.99/1,250; 3,850 (3,000+850)/$49.99/2,500; 8,100 (6,000+2,100)/$99.99/5,000. Memberships: Prime monthly/$0.99/50; Prime Plus monthly/$9.99/500 or first month $4.99/250; Royale Pass 600 UC/$9.99/500; Elite Pass Plus 1,800 UC/$24.99/1,250.
- Mobile Legends: 86 (78+8)/$1.99/100; 172 (156+16)/$3.99/200; 257 (234+23)/$4.99/250; 706 (625+81)/$14.99/750; 2,195 (1,860+335)/$39.99/2,000. Memberships: Weekly Diamond Pass 220/$1.99/100; Starlight monthly/$4.99/250; Starlight Plus/$9.99/500; Twilight Pass/$9.99/500.
- Roblox Robux: 500 (400+100 bonus)/$4.99/250; 1,000 (800+200)/$9.99/500; 2,000 (1,700+300)/$19.99/1,000; 5,250 (4,500+750)/$49.99/2,500; 11,000 (10,000+1,000)/$99.99/5,000. Premium monthly: 450/$4.99/250; 1,000/$9.99/500; 2,200/$19.99/1,000.
- eFootball coins: 100/$0.99/50; 300/$2.99/150; 500/$4.99/250; 1,040/$9.99/500; 2,130/$19.99/1,000; 5,700/$49.99/2,500.
- Supercell: Clash of Clans Gold Pass/$6.99/350; Brawl Stars Brawl Pass/$6.99/350; Brawl Pass Plus/$9.99/500; Clash Royale Diamond Pass/$11.99/600.
- TikTok Coins: 70/$0.99/50; 350/$4.99/250; 700/$9.99/500; 1,400/$19.99/1,000; 3,500/$49.99/2,500; 7,000/$99.99/5,000. Telegram Premium: 1 month/$4.99/250; 3 months/$11.99/600; 12 months/$35.99/1,800. Discord Nitro Basic monthly/$2.99/150; Nitro monthly/$9.99/500.
- Streaming: Shahid VIP monthly profile/user $3.99–$4.99/200–250; full account $7.99–$9.99/400–500; VIP + Sports $13.99–$14.99/700–750. Netflix private UHD profile $3.99–$4.99/200–250; full 4-screen account $14.99–$17.99/750–900. YouTube Premium Individual monthly/$13.99/700. Spotify Individual monthly $5.99–$10.99/300–550.
- AI/design: ChatGPT Plus monthly/$20/1,000; Google AI Pro/Gemini Advanced monthly/$19.99/1,000; Canva Pro monthly/$12.99/650; CapCut Pro monthly/$9.99/500.

### Catalog implementation requirements from owner price list
- Use the owner-provided exact USD price as `source_price_usd` and the DB's generated MRU price as `ceil(USD × 50)`. If a range is given, create separate selectable SKUs for low/high prices only when package type/region/account-sharing distinctions are explicit; otherwise keep it as a range quote and do not pretend it is one fixed SKU.
- For first-month promos, create a separate promo SKU with explicit "first month only" term and conditions; do not confuse with recurring regular monthly price.
- Product names must show game/app, package/quantity, bonus, membership/pass, duration, and fulfillment type where relevant.
- Account sharing / profile offers are not authorized for automatic catalog activation. Prefer direct top-up, user-owned account activation, or official redeemable codes; do not collect customer passwords. For "account ready" offers, leave inactive pending proof of authorized supply and clear account ownership/security policy.
- Every item should start inactive until the admin verifies the exact SKU, source link, region/platform and fulfillment route. Keep the current 7-day freshness enforcement.
- No live catalog rows were inserted as part of documenting this owner-approved list.

## 22. Owner-approved catalog scope & PR #18 (2026-12-04)

- The owner has supplied the exact retail USD/MRU price list for Free Fire, FC Mobile, PUBG Mobile, Mobile Legends, Roblox, eFootball, Supercell games, TikTok Coins, Telegram Premium, Discord Nitro, Shahid, Netflix, YouTube Premium, Spotify, ChatGPT Plus, Google AI Pro, Canva Pro and CapCut Pro. See section 21 for the complete transcription.
- For the actual catalog, use the owner-provided USD price values and generated MRU formula `ceil(USD × 50)`; this is the owner-approved selling price, distinct from third-party or regional pricing research. Keep the supplied promotional price (e.g. first month) separate from recurring price.
- New draft PR #18: https://github.com/ma32304298-droid/amir-shop/pull/18
  - Branch: `feature/user-confirmed-catalog-prices`
  - Base: `feature/payment-account-safety`
  - Adds admin and storefront catalog filters for `streaming_subscription` and `design_subscription`; expands the SQL category constraint; adds a Playwright test.
  - Latest head: `939ab52056a145d8a1498eea47ba290d83bbdae3`
  - Open, Draft, unmerged. CI not yet verified.
- Do not seed the full price list automatically into production. First prepare inactive catalog draft SKUs with exact package/term/bonus/region/source and fulfillment notes. For ranges, create separate offers only if the SKU distinction is clear. Keep shared-account/profile offers inactive pending legitimate supplier and account-security verification.
- No PR merge, live Supabase migration, or production deployment occurred.


## 23. Price staging implementation checkpoint (2026-12-04)

- Added `catalog/owner-approved-price-draft.json` on feature branch `feature/user-confirmed-catalog-prices`, containing 88 individual owner-approved package/price entries across the supplied game, social, streaming, AI and design categories. Exact USD/MRU amounts retained; arithmetic validation confirmed every MRU entry equals `ceil(USD × 50)`.
- Free Fire Booyah Pass price range was split into separate 310-diamond/$2.99/150 MRU and 520-diamond/$4.99/250 MRU draft options.
- Added migration `20261204120000_owner_price_catalog_staging.sql` to create a private staging table `catalog_price_drafts` and seed all 88 draft entries. It has RLS enabled and no client policies/grants; staged prices are not public products and do not activate storefront listings. Requires review before migration.
- Added migration `20261204121500_add_new_catalog_games_inactive.sql` to add Mobile Legends, Roblox, Clash of Clans, Brawl Stars and Clash Royale as inactive placeholders only, using a case-insensitive NOT EXISTS check to avoid duplicate names.
- Latest commits on feature branch: `1177f6e833393596b3df34ac33d52ea2063a6913` (price staging migration) and `72e23d90449d685e32ac7179c8a2345063b94ef5` (inactive game placeholders).
- No migration was applied to Supabase, no live rows were inserted, no product was activated, no PR was merged, and no production deployment occurred.
- CI for these latest commits remains unverified; previous workflow lookup returned no runs for the exact commits.


## 24. Admin price-draft review RPC implementation (2026-12-04 16:50 UTC)

### CI recheck on PR #18 latest head
- PR #18 head 30068a17ffe44147773ca8d7e10cc15c1304c105 is open, Draft, unmerged, mergeable=true at latest metadata check.
- Workflow run 47379564235 completed SUCCESS on this exact head.
- build-and-typecheck: success; pnpm install and Vite build passed.
- storefront-e2e: success; static validators (workflow, MRU pricing, catalog checkout, fulfillment, notifications, price freshness, payment account safety) passed; Chromium installed; Playwright storefront tests passed.

### PR #19 implementation
- New branch feature/admin-price-draft-review starts exactly from PR #18 head 30068a17...
- Draft PR #19: https://github.com/ma32304298-droid/amir-shop/pull/19
- Current head: d881f315f83d6ad1600064d626773933551afd76; base feature/user-confirmed-catalog-prices at 30068a17...; open, Draft, unmerged. Initial mergeable metadata false; refresh after CI/review.
- Added migration 20261204140000_admin_price_draft_review_rpc.sql with admin-only SECURITY DEFINER RPCs to list private draft rows, record review states/evidence, and promote a fully reviewed draft to a public catalog product.
- Review evidence fields include source URL/freshness, verified region/platform, supplier identity, and evidence URLs for region/platform/supplier/fulfillment.
- Promotion requires all four review states verified, complete evidence, HTTPS source, and source verification within 7 days. It creates catalog_products.active=false; no automatic publication.
- Direct anon/authenticated table grants remain revoked. RPCs check private.is_admin(), revoke public/anon execution, and grant authenticated execution only.
- Added validate-price-draft-review.mjs, registered validate:price-draft-review in e2e package, and added CI step.
- Latest head has not yet returned a workflow run; no CI result is claimed for PR #19.
- SQL static validator is an initial safeguard, not a substitute for migration execution/review against a controlled database. No live Supabase migration was applied.

### Next
1. Wait/check PR #19 CI; inspect any failures and fix in the feature branch.
2. Review SQL function signature/grants, private.is_admin() compatibility, and catalog product constraints; add DB-level tests or local Supabase migration checks if environment allows.
3. Only after RPC security and tests are verified, add an Arabic admin UI that uses the RPCs and never queries catalog_price_drafts directly.
4. Keep all product rows inactive and require a separate human activation after regional supply and fulfillment validation.
5. Do not merge PR #18/#19, apply live migrations, or deploy without explicit user approval.

## 25. PR #19 CI first pass and validator correction (2026-12-04 16:55 UTC)

- PR #19 initial CI run 47380113531 started on head d881f315f83d6ad1600064d626773933551afd76.
- Build/typecheck was still in progress at the last job poll; no conclusion yet.
- All existing static validators passed in the storefront-e2e job up to the new private-draft validator, which failed. Chromium and browser tests were skipped due to that failure.
- Investigated the new validator: the inactive-only SQL assertion incorrectly matched `active,` although the INSERT column list ends in `active)`. Corrected the assertion to match `source_verified_at, active) values ... false`.
- Corrected validator commit: f42453b3ca15d759cd58e812e3a0a95fe170783e. PR #19 now points to this latest head and is still Draft/open/unmerged/mergeable=true.
- A workflow run for the corrected head has not yet been returned; latest CI remains pending. Do not claim PR #19 tests passed.
- No live migration, merge, deploy, public product creation or activation occurred.
 
## 26. Admin price-draft review UI and hardening (2026-12-04, latest GitHub check)
 
- PR #19 remains open, Draft, unmerged; branch `feature/admin-price-draft-review`, base `feature/user-confirmed-catalog-prices` at `30068a17...`; latest head `60a451563354dd16add3fff251f621c28bae63eb`. Metadata mergeable=true at the latest refresh.
- CI run `47380278689` succeeded on earlier head `f42453b3...`: build/typecheck, all current static validators, Chromium install, and storefront Playwright tests passed.
- Since that CI run, added:
  - Arabic admin review page `src/pages/admin/price-draft-review.tsx` at route `/admin/price-drafts`.
  - Admin sidebar navigation link.
  - Supabase Database types for three review RPCs.
  - Static UI integration validator `validate-price-draft-ui.mjs`, registered in e2e package and CI.
  - Native date/time input for source verification.
  - Stronger SQL validation: HTTPS values reject whitespace/empty host, null review statuses and null slug rejected.
- Newest head workflow run lookup currently returns no run; do not claim latest UI/SQL hardening is CI-tested yet. Prior successful run predates UI/type/workflow additions.
- PR description updated to document scope and validation caveat.
- Supabase documentation review confirms RLS must remain enabled on exposed tables and role grants/policies should be narrow. Draft staging remains private; admin RPC checks `private.is_admin()`.
- No live DB migration applied, no public product promoted/activated, no merge/deploy.
 
### Remaining work
1. Obtain a CI result for current PR #19 head; resolve build/static/browser failures in the feature branch.
2. SQL still needs controlled execution/review against the target schema; live Supabase currently lacks the new staging table because the migration stack is unmerged/unapplied.
3. Continue comprehensive app review: catalog checkout and order snapshot integrity, admin payment/account safety, owner bootstrap, delivery access control, customer notifications, locale/mobile/accessibility and deploy build configuration.
4. Finish with a readiness report, leaving only real owner credentials/payment destinations/Supabase account recovery and explicit merge/deploy steps to the owner.


## 27. Draft RLS policy consolidation PR #20 (2026-12-04 17:10 UTC)

- Live Supabase read-only inspection confirmed 10 `multiple_permissive_policies` performance warnings across games, orders, packages, payment_accounts, payment_methods, payment_proofs and profiles. Security advisor currently reports no security findings; health check complete/no findings.
- Inspected actual `pg_policies` rows and confirmed current `private.is_admin()` is SECURITY DEFINER, STABLE, search_path pg_catalog/public, and checks the authenticated user's `profiles.is_admin=true`.
- Confirmed authenticated profile UPDATE column grants are limited to `display_name` and `phone`; `is_admin` and `role` are not client-updateable.
- Added migration `20261204150000_consolidate_permissive_rls_policies.sql` on branch `feature/consolidated-rls-policies`: merges SELECT/INSERT policy conditions to avoid redundant permissive policies while preserving active-only anonymous storefront reads, owner-only customer records, pending-only customer order creation, and admin-only write paths. No grants are added.
- Added static validator `validate-rls-consolidation.mjs`, registered in e2e package and CI.
- Draft PR #20: https://github.com/ma32304298-droid/amir-shop/pull/20, base PR #19 branch, latest head `0ef79d16864c771f7cc642a0d3cf72a95d63bbff`. Open/Draft/unmerged; initial mergeable metadata false.
- CI for PR #20 latest head has not returned; static policy validation and controlled SQL migration testing remain pending. No migration applied to live Supabase.

### Current project readiness observations
- Live Supabase migration history contains the security/admin/bootstrap/order/payment/notification migrations through `20261201113557 secure_owner_email_bootstrap`; digital catalog schema and staging tables are not live yet.
- Live Supabase security advisor: complete, no findings at warning/critical threshold. Health advisor: complete, no findings. Performance advisor has 10 duplicate permissive policy warnings, 1 unindexed FK info item, 13 unused index info items. The RLS consolidation draft addresses the 10 duplicate-policy warnings only; index recommendations should be considered after workload and query evidence, not blindly applied.
- No Auth users/admin profiles, no active payment receiving accounts, no catalog product offers currently active. Storefront must remain closed to purchases until owner setup, verified stock and genuine receiving accounts are configured.


## 28. PR #19/#25 full CI and RLS policy review (2026-12-04 21:25 UTC)

### Current GitHub state
- PR #19 https://github.com/ma32304298-droid/amir-shop/pull/19 remains open, Draft, unmerged, mergeable=true. Branch `feature/admin-price-draft-review`; head `0d7136dc50a43bcf936b82282c9d496897916453`; base PR #18 head `30068a17ffe44147773ca8d7e10cc15c1304c105`.
- PR #19 CI run `47386057991` completed SUCCESS on exact latest head: build/typecheck passed; all static validators passed (price conversion, checkout security, manual fulfillment, notifications, source freshness, payment destinations, private RPCs, admin UI); Chromium install and storefront Playwright browser tests passed.
- PR #25 https://github.com/ma32304298-droid/amir-shop/pull/25 remains open, Draft, unmerged, mergeable=true. Branch `feature/consolidated-rls-policies-final-stack`; head `b35f93f4e5e5bc51239e08222ee6b8bd52206c1f`; base PR #19 exact head `0d7136dc50a43bcf936b82282c9d496897916453`.
- PR #25 CI run `47386416222` completed SUCCESS on exact latest head: build/typecheck, all prior validators, new RLS consolidation validator, Chromium install, and storefront Playwright browser tests passed.

### Read-only live policy comparison
- Queried live `pg_policies` for games, orders, packages, payment_accounts, payment_methods, payment_proofs and profiles. Current policies match the expected names/conditions in the draft migration; no live policy was altered.
- Draft migration drops the existing admin ALL policy plus duplicated storefront/owner policies, then recreates separate role-specific SELECT and admin INSERT/UPDATE/DELETE policies or owner-scoped INSERT/UPDATE. Admin checks use `private.is_admin()`; owner checks use `(select auth.uid())`; order creation remains pending-only for customers.
- Static CI and read-only policy comparison passed, but this is not a controlled database migration execution. Keep SQL migration review and post-migration advisor check outstanding before merge.

### Safety / next
- No PR merged; no production deploy; no live migration applied; no account ownership, payment destination, admin bootstrap, or product activation changes.
- Next work: comprehensive app/schema review and controlled SQL validation plan; recheck the full PR ancestry stack (#18 → #19 → #25) and verify no missing base commits; continue official supplier/region/fulfillment verification and owner setup checklist.
- Store remains not launch-ready: no admin Auth profile, no active receiving payment accounts, and no live public verified digital catalog.


## 29. Complete PR stack ancestry and CI matrix (2026-12-04 21:30 UTC)

### Branch ancestry verification
GitHub compare confirms the current sequential feature branches have no missing ancestor commits:
- PR #8 pricing → #9 general catalog: #9 is 11 commits ahead, 0 behind.
- PR #9 → #10 catalog order snapshots: 7 ahead, 0 behind.
- PR #10 → #11 storefront checkout: 18 ahead, 0 behind.
- PR #11 → #12 manual fulfillment: 13 ahead, 0 behind.
- PR #12 → #13 notifications: 17 ahead, 0 behind.
- PR #13 → #14 price freshness: 10 ahead, 0 behind.
- PR #14 → #15 payment destination guard: 8 ahead, 0 behind.
- PR #15 → #18 owner price staging/categories: 27 ahead, 0 behind.
- PR #18 → #19 admin draft review: 24 ahead, 0 behind.
- PR #19 → #25 RLS consolidation: 4 ahead, 0 behind.

### Current head CI matrix
- PR #8 run 47231438655: success
- PR #9 run 47231517011: success
- PR #10 run 47231537869: success
- PR #11 run 47231550545: success
- PR #12 run 47231556288: success
- PR #13 run 47231563797: success
- PR #14 run 47231576704: success
- PR #15 run 47231586954: success
- PR #17 run 47231594441: success (historical/superseded PR; do not merge)
- PR #18 run 47379564235: success
- PR #19 run 47386057991: success
- PR #25 run 47386416222: success
- PR #16 documentation PR run 47428585674 is still in progress at the time of this check; no conclusion claimed.

All feature PRs listed remain Draft/unmerged; ancestry and green CI are evidence for review, not approval to merge. No live migrations or deploys.


## 30. Admin bootstrap, README launch checklist, and Vercel connection check (2026-12-04 21:35 UTC)

- Read the live feature-stack owner-bootstrap migration and admin login. First-admin bootstrap checks authenticated user ID, verified email against the configured owner identity, and absence of any existing admin; an advisory transaction lock serializes concurrent first-admin attempts. Once configured, bootstrap is permanently closed. No owner account/profile has been created.
- README launch checklist is accurate as a manual runbook: use public Supabase URL/anon key only in frontend, verify admin/non-admin access, configure real products and receiving accounts, run a test order, check order/proof isolation, verify email sender domain, and review mobile RTL/production settings before owner-approved deployment.
- Vercel connector currently lists team amir (amir-86ce) and can see the GitHub repository ma32304298-droid/amir-shop, default branch main; however, list_projects returns zero projects for both the connected user and team. Thus repository access is verified, but a Vercel project/deployment is not currently visible through this connection. Do not claim a deployment exists or create one without explicit launch approval.
- Documentation PR #16 run 47428585674 has build/typecheck success; it is a documentation branch, so no storefront browser job was scheduled.
- No Auth account, project, domain, environment variable, migration, payment destination, PR merge, or deployment was created/changed.


## 31. Owner price draft ↔ SQL seed consistency audit (2026-12-04 21:40 UTC)

- Parsed `catalog/owner-approved-price-draft.json` and the private staging migration seed tuples from the current PR #25 stack.
- Verified exact 88 JSON products vs 88 SQL seed rows: source-list item number, brand, corrected category, package label, USD owner price, and computed MRU `ceil(USD × 50)` all match. Zero mismatches found.
- Applied the category correction migration's intended ranges during comparison (PUBG UC top-ups, game passes/memberships, and app memberships). The SQL seed remains private draft data; it is not live or public catalog content.
- No files or database rows changed in this audit.


## 32. Checkout, payment-proof, fulfillment, notifications and freshness SQL review (2026-12-04 21:45 UTC)

Reviewed the current PR #25 feature-stack migration definitions (read-only; no SQL applied):
- Payment-proof insert trigger requires auth, order ownership, pending initial state, DB-calculated order total, user/order-scoped proof path, and an active method + active receiver. On update, proof identity/amount/path/reference are immutable and review is admin-only.
- Delivery records are admin-managed; customer SELECT requires delivered status and own order. Delivery trigger requires paid/processing order, delivery content, blocks moving records between orders or reverting delivered to draft, and completion trigger marks the order complete only after delivery. Catalog-order completion guard requires a delivered record.
- Notification triggers generate fixed database-derived text, use unique event keys for idempotency, and customer mark-read RPC checks auth.uid plus customer audience/ownership.
- Catalog activation/order insert both enforce source verification within seven days and reject future timestamps; payment receiver activation requires a non-empty account number or HTTPS QR.
- These SQL definitions and existing static invariants appear aligned with the intended access model in this review; actual migration execution, role-level integration tests and post-migration Supabase advisors remain required before merge. No security guarantee is inferred from static inspection alone.


## 33. Admin price-draft promotion stale-review bug fixed in PR #26 (2026-12-04 21:38 UTC)

### Bug found
The `/admin/price-drafts` form allowed an admin to edit the review fields, then press “Create inactive product” without first pressing “Save review”. The promotion RPC reads the saved private draft record, not the unsaved client form state. This could lead to a confusing failed promotion or the backend evaluating older evidence while the UI showed new values.

### Fix and regression guard
- Created branch `feature/admin-price-draft-promote-save-fix` stacked directly on PR #25 head `b35f93f4e5e5bc51239e08222ee6b8bd52206c1f`.
- Extracted the review update RPC into `persistReview()`.
- Both Save and Promote now use the same persistence helper; Promote saves current values first and aborts if that save fails, then calls the guarded promotion RPC.
- Added a static regression assertion to `validate-price-draft-ui.mjs` requiring the promotion handler to await `persistReview()` before the promotion RPC.
- Verified directly that the validator's handler regex matches the current source and that the promote handler contains the awaited persistence call and RPC.
- Draft PR #26: https://github.com/ma32304298-droid/amir-shop/pull/26, base PR #25 branch, head `1a5e6ee08d72d753079a6e02cb96889c47482261`. Open/Draft/unmerged. GitHub workflow run lookup had not returned a run at this status update; do not claim CI passed until the run/jobs are confirmed.

### Safety
No PR merged, no live migration applied, no deployment, and no product promoted/activated in the database. This is an app/UI behavior fix only.


## 34. Additional checkout/order operations review (2026-12-04 21:42 UTC)

- Reviewed catalog listing and checkout code, customer order details/history, admin order operations, the order price-snapshot migration, private proof submission, proof-review-to-order-status trigger, catalog product RLS/price schema, and owner price draft staging.
- Client checkout creates a pending order from product ID/required customer input; PostgreSQL calculates MRU total and immutable product snapshots from the active catalog row. Proof amount is tied to the order total, proof path is user/order scoped, and payment proof review synchronizes pending orders to paid/rejected through DB trigger.
- Catalog UI filters active rows by source timestamp no older than seven days; database triggers separately reject stale active product updates and stale catalog order inserts. Admin status updates cannot change commercial order identity or price snapshots; catalog completion requires a delivered fulfillment record.
- Browser E2E tests use mocked Supabase REST fixtures and explicitly do not write to production. They cover RTL Arabic storefront, mobile nav, language switch, no legacy package checkout without valid MRU price, digital catalog display, no checkout without configured receiving account, and serious/critical automated accessibility checks.
- This review is source inspection plus existing CI; it does not replace DB integration tests with authenticated customer/admin roles or live migration validation. No app/database state changed during review.


### PR #26 CI completion update (2026-12-04 21:48 UTC)
- Workflow run `47430279199` completed SUCCESS on exact PR #26 head `1a5e6ee08d72d753079a6e02cb96889c47482261`.
- Build/typecheck passed; all static validators passed including new save-before-promote assertion; Chromium installation and storefront Playwright tests passed.
- Updated PR #26 body to include completed CI evidence. PR remains open, Draft, unmerged, mergeable=true.


## 35. Vercel hosting config brought into latest feature stack (2026-12-04 21:50 UTC)

- Found PR #7 hosting fix was an open Draft branch outside the current #8–#26 stack. The latest Vite config still required PORT and BASE_PATH at build time, which could prevent static-host builds when Vercel does not inject those values.
- Created PR #27 stacked on PR #26, preserving the current app/security fixes. GitHub compare confirms PR #27 is 5 commits ahead and 0 behind PR #26.
- Included the previously CI-tested Vite hosting adjustment: optional PORT with validated integer range, BASE_PATH defaults to `/`, local dev/preview fallback ports remain 5173/4173.
- Added root `vercel.json`: pnpm workspace install/build, output directory `artifacts/amir-shop/dist/public`, Vite framework, SPA rewrite to `/index.html` for Wouter deep links.
- Added a hosting config validator and CI steps to build Amir Shop with empty PORT/BASE_PATH and validate Vercel output/rewrite settings.
- PR #27: https://github.com/ma32304298-droid/amir-shop/pull/27, open/Draft/unmerged. Latest head `aa024f5e78613e7f7b3cb3e084c52d99f92a90e2`; workflow lookup had not surfaced a run yet. Await fresh CI before calling this validated.
- This prepares repository configuration only. Vercel connector still sees no project for the repo/team, and no project/environment/deployment was created.


### PR #27 first CI failure and test-path correction (2026-12-04 21:52 UTC)
- First CI run `47430769107` on earlier PR #27 head passed the normal build and the Vercel static-host build with empty PORT/BASE_PATH. All pre-existing validators passed.
- New hosting validator failed only because its relative path to root `vercel.json` was one directory too shallow when run from `artifacts/amir-shop/e2e` (ENOENT). No application build failure was observed.
- Corrected validator path to `../../../vercel.json` on branch `feature/vercel-static-hosting-config`; latest head now `f0e9f53427c9e56f4c7822295c7e59ed25b4718e`. Awaiting fresh CI on this head; do not mark PR #27 green yet.


### PR #16 documentation CI completion (2026-12-04 21:53 UTC)
- Current documentation branch head `894f4839f3205af2a099bab09175dcc054340218` workflow run `47430816617` completed build/typecheck SUCCESS. Documentation changes are in the open Draft PR #16, not merged to main.


### PR #27 corrected-head CI progress (2026-12-04 21:54 UTC)
- New run `47430932787` started on head `f0e9f53427c9e56f4c7822295c7e59ed25b4718e` after the path fix.
- Build/typecheck succeeded, including the new Vercel build with empty PORT and BASE_PATH.
- All existing security/pricing/admin/RLS validators and the new Vercel hosting validator passed.
- Chromium install is currently in progress; Playwright storefront tests are still pending. No final CI success claimed yet.


### PR #27 full CI success (2026-12-04 21:56 UTC)
- Corrected head `f0e9f53427c9e56f4c7822295c7e59ed25b4718e` workflow run `47430932787` completed SUCCESS.
- Both jobs passed: build/typecheck including static-host build with blank PORT/BASE_PATH; all validators; Chromium install; storefront Playwright browser suite.
- PR #27 remains open, Draft, unmerged, mergeable=true. PR #26 remains open, Draft, unmerged, mergeable=true. Stack compare #26 → #27: 6 ahead, 0 behind.
- No merge, Vercel project, env vars, deploy, or Supabase mutation.


### Vercel owner runbook added (2026-12-04 21:57 UTC)
- Added `docs/VERCEL_OWNER_SETUP.md` to PR #27 branch. It specifies repository-root Vercel project settings, pnpm build/output path, SPA deep-link handling, required public Supabase frontend env vars, secrets that must never be exposed as VITE values, Preview-first validation, and owner approval required before Production/domain launch.
- Current PR #27 head advanced to `7389c5c4a925a161c30410e5164ae970625c804c`; a new workflow run had not surfaced at this exact check. Recheck CI before marking the latest commit green.
- This is documentation/config only; no Vercel project or deployment created.


## 36. Official subscription price / country eligibility recheck (2026-12-04)

### Verified directly from official pages
- Spotify Mauritania official Premium page lists Individual US$3.29/mo, Student US$1.69/mo (eligible students only), Duo US$4.49/mo (two people at same address), and Family US$5.79/mo (up to six family members at same address). At fixed 50 MRU/USD, the reference MRU conversion is 165, 85, 225, 290 respectively using ceil. Official page: https://www.spotify.com/mr-en/premium/ . This contradicts the private draft's current Spotify rows ($5.99 and $10.99 both labelled Individual); flag these as unverified/out-of-date and do not promote. Prices are source subscription references, not proof that store can resell/fulfill via local wallets.
- Spotify's official availability list includes Mauritania: https://support.spotify.com/md-en/article/where-spotify-is-available/ .
- YouTube official paid-membership availability list includes Senegal but not Mauritania: https://support.google.com/youtube/answer/6307365?hl=en . The draft YouTube Premium row should remain inactive unless the official country list or account checkout changes; do not use VPN/region circumvention or shared-account resale.
- OpenAI Help Center states ChatGPT Plus is US$20/month and API usage is separate: https://help.openai.com/en/articles/6950777-what-is-chatgpt-plus . At 50 MRU/USD, simple reference conversion is 1,000 MRU, but it is not a Mauritania-local checkout quote or an authorized resale/fulfillment method. OpenAI's multi-currency page says web checkout price/billing currency shown at checkout may differ from US conversion: https://help.openai.com/en/articles/10421635-multicurrency-billing .
- Canva official pricing page currently displays global Pro pricing that may be account/localized (US page: https://www.canva.com/pricing/); it is not a verified Mauritania checkout quote. A local third-party seller page advertises 200 MRU/month and 2,000 MRU/year but labels these offers sold out and claims operator access; it is an unverified supplier lead, not approval: https://rimcarte.com/produits/canva .
- CapCut official pricing help explicitly says prices vary by region, device and promotions, and directs customers to the logged-in account's Upgrade screen: https://www.capcut.com/help/how-much-does-capcut-pro-cost . The draft $9.99/month is not verified for Mauritania and must remain inactive.
- Netflix local price tables from third-party price trackers list Mobile $2.99, Basic $3.99, Standard $7.99, Premium $9.99 in Mauritania, but Netflix's own Help page requires country selection and describes household/extra-member rules; the tracker is not a supplier or authorization source. Keep all profile/full-account/shared access offers inactive until official checkout price and lawful delivery are verified. Tracker reference: https://worldpriceindex.org/subscriptions/netflix/mauritania ; official help: https://help.netflix.com/en/node/24926 .

### Decision
- No product was activated, no supplier approved, no price seeded into public catalog, and no payment/fulfillment promise changed by this research.
- Correct/annotate the private owner price draft during a later catalog-data revision; do not silently reinterpret the 88 owner-provided price inputs as verified retail quotes.


## 37. Mauritania local supplier / competitor research leads (2026-12-04)

These are market leads and published catalog references only. They are not publisher-authorized supplier approvals, proof of wholesale terms, or stock commitments. Do not seed/activate products based on competitor listings alone.

- **Chenguity Store** (`https://chenguity.store/`): Mauritanian digital storefront, Bankily payment, claims direct ID-based top-up and local delivery. Free Fire listing states prices last updated 2026-11-26: 110 diamonds 46 MRU, 231 92 MRU, 583 230 MRU, 1,188 459 MRU, 2,420 912 MRU, Weekly Lite 50 MRU. It advertises a no-password ID top-up path, but provider authorization, wholesale margin, refund/SLA, and reseller terms remain unverified. Product page: https://chenguity.store/free-fire/top-up ; terms/about: https://chenguity.store/fr/about .
- **Bedel / Bedel Charge** (`https://bedel.mr/`): local Mauritanian software company advertises PUBG UC, Free Fire diamonds, console/Steam/Apple gift balances, Netflix/Shahid/Anghami with Bankily, Masrivi and Sedad; its guides also list services such as ChatGPT, Facebook/TikTok Ads and Odoo. Public pages do not disclose the store's wholesale/reseller agreement or itemized current prices. Treat as a possible supplier/competitor to investigate, not approved source. Guides: https://bedel.mr/en/guides .
- **Gifty MR (Digi Wave SARL)**: Google Play listing describes Mauritanian gift cards/subscriptions and local Bankily/Masrivi/Sedad payment, with code delivery after confirmation. App listing shows a very small initial download footprint; operational reliability, inventory, source of codes, wholesale availability and legal terms need due diligence. https://play.google.com/store/apps/details?hl=en_US&id=com.digiwave.giftmr .
- **RimCarte**: advertises Bankily/Masrivi/Sedad and local digital codes/subscriptions; some displayed Canva offer claims 200 MRU monthly / 2,000 MRU annual but was sold out in the inspected page. No reseller authorization or wholesale arrangement verified. https://rimcarte.com/produits/canva .
- **Master Store**: public listing advertises many AI/app/game offers but often labels fulfillment as ready accounts or stock-checking; this is not a clean supply chain for Amir Shop and must not be copied without verifying ownership transfer, account terms, credentials policy, and vendor source. https://masterstore.website/ .

### Free Fire decision
- Official Garena support says diamonds should be bought through official PagoStore/in-game channels and prices/payment methods vary by country: https://ffsoporte.garena.com/hc/es-419/articles/360031231652--D%C3%B3nde-puedo-comprar-diamantes .
- Shop2Game's live page is currently clearly labeled MENA and shows card checkout; a region parameter `MA` resolves to Morocco, not Mauritania. Thus its MENA/Morocco prices do not establish Mauritanian official pricing or local Bankily compatibility.
- Chenguity's public MRU price list is a plausible local retail benchmark but not proof of Garena authorization. Keep the offer draft inactive until supplier terms, direct delivery reliability, player region compatibility and actual test fulfillment are confirmed.

No supplier account was created, contacted, or connected. No customer account, product price, public catalog row, payment receiver, or fulfillment workflow changed.


## 38. Fresh read-only Supabase readiness/advisor check (2026-12-04 21:58 UTC)

- Read-only SQL confirms: 0 Auth users, 0 admin profiles, 0 active payment receiving accounts, 4 active payment method records.
- A combined count query against `catalog_products`/`catalog_price_drafts` failed because those relations do not exist on the live DB yet. This confirms the current staging/catalog migrations remain unmerged/unapplied; it is not a product count of zero from existing tables.
- Live migration history still ends at `20261201113557 secure_owner_email_bootstrap`; PR #8–#27 catalog/RLS/hosting feature migrations have not been applied.
- Supabase advisors complete: security and health checks no findings; performance advisor still reports 10 duplicate permissive policy warnings (same tables targeted by PR #25), 1 unindexed FK info, and 13 unused-index info items. Security advisor also reports two informational RLS-enabled/no-policy tables (`admin_bootstrap_tokens`, `audit_logs`), intentionally inaccessible under current policy model. Do not add broad access policies merely to silence info warnings.
- No live DB writes performed. Store remains not ready for live orders until owner admin, genuine receiver accounts, verified products, and controlled integration tests are set up.


## 39. Latest PR and documentation CI refresh (2026-12-04 22:05 UTC)

- Refreshed GitHub metadata: PR #16 (documentation), #25 (RLS consolidation), #26 (admin price-draft save-before-promote fix), and #27 (Vercel static SPA hosting config) are all open, Draft, unmerged, and currently mergeable.
- PR #16 latest head remains `ccbec427905efa2c5df1c06cf2f278f9ba078f6f`; workflow run `47431588986` completed SUCCESS (build/typecheck job).
- PR #27 latest head remains `7389c5c4a925a161c30410e5164ae970625c804c`; workflow run `47431196254` completed SUCCESS. This confirms the owner Vercel runbook commit is CI-green.
- PR #26 CI remains green on `1a5e6ee08d72d753079a6e02cb96889c47482261`; PR #25 is the RLS consolidation ancestor and has its previously recorded passing CI.
- PR #27 remains stacked atop #26; no merge, production deploy, Vercel project creation, Supabase live migration, or payment configuration has occurred.

### Remaining engineering gaps to address before owner launch
- Admin price-draft workflow currently offers review/save/promote logic but still needs a usability/security review for listing, filtering, source evidence display, freshness/region/platform/supplier/fulfillment verification, safe inactive-product creation, and recoverable error states. Do not weaken RPC promotion gates.
- CI browser tests rely on mocked Supabase REST fixtures. Add a dedicated migration/integration test plan using isolated Supabase local/test project and explicit anon/customer/admin roles before any live migration.
- Recheck the full stacked PR ancestry and all CI after any new feature branch; keep branches Draft/unmerged.
- Owner tasks remain account recovery, verified first-admin setup, genuine payment receiving destinations, supplier and fulfillment verification, test purchases, and explicit approval for merge/launch.

No source code or live service changed in this status refresh.


## 40. Admin private price-draft usability PR opened (2026-12-04 22:10 UTC)

- Created Draft PR #28: https://github.com/ma32304298-droid/amir-shop/pull/28, branch `feature/admin-price-draft-search-filter`, stacked on PR #27 head `7389c5c4a925a161c30410e5164ae970625c804c`.
- Latest PR #28 head: `9df27144cef4db7c46e609cb56703d9e68bf0e33`; changed files are the admin price-draft review page and its existing static UI validator.
- Added local search across brand/package/category/source item number; category and state filters (private draft vs already promoted inactive product); visible filtered/total count; and an explicit empty-results row. All filtering operates on admin-loaded data locally; no new database/RPC or public catalog path.
- Validator now asserts these controls exist alongside the pre-existing RPC-only access, fresh evidence, and save-before-promote safety guards.
- PR #28 currently open, Draft, unmerged, mergeable=true. At this update no workflow run/status check has surfaced for its head; CI is pending/unverified. Do not claim tests pass until GitHub Actions confirms.
- No live Supabase changes, migrations, PR merges, or deployments.


## 41. Fresh live GitHub verification and PR #28 CI repair (2026-12-06 UTC)

### Current GitHub state
- Refetched the complete handoff file from `docs/project-status-memory` and checked live open PR metadata, branch refs, latest commit search, and Vercel team context.
- PR #25 RLS consolidation: open, Draft, unmerged, mergeable=true; head `b35f93f4e5e5bc51239e08222ee6b8bd52206c1f`.
- PR #26 save-before-promote bug fix: open, Draft, unmerged, mergeable=true; head `1a5e6ee08d72d753079a6e02cb96889c47482261`; CI run `47430279199` successful.
- PR #27 Vercel static hosting prep: open, Draft, unmerged, mergeable=true; head `7389c5c4a925a161c30410e5164ae970625c804c`; CI run `47431196254` successful, including normal workspace build, static-host build, validators, Chromium/Playwright.
- PR #28 admin price-draft search/filter: open, Draft, unmerged, mergeable=true; latest previous head `9df27144cef4db7c46e609cb56703d9e68bf0e33`, stacked on #27.
- Live branch refs show #28 branch still current atop #27. Main currently at `ada2fbec26464251b6d98fe0fedb6f17169709bb`. No PR merged.

### PR #28 CI failure diagnosis and fix
- New CI run `47432324408` on old #28 head failed. All static validators passed; both build/typecheck and Playwright E2E failed.
- Build root cause: TS2657 in `artifacts/amir-shop/src/pages/admin/price-draft-review.tsx:25`: ternary's false branch emitted multiple sibling JSX elements without a parent wrapper. The 11 E2E failures were cascading because the app build/typecheck failed first; reported UI test locator timeout was not treated as an independent confirmed product regression.
- Applied minimal JSX fragment wrapper around the loading=false branch, preserving UI and filtering logic. New commit: `474e6e752e6e5c219742f5642d559033b1fe4ce1` ("Fix JSX sibling wrapper in price draft filters"). Branch: `feature/admin-price-draft-search-filter`.
- Checked GitHub Actions runs for the new exact commit; none had surfaced at update time. CI is pending/unverified; do not claim fix passes until latest run completes.
- Change is isolated to the PR #28 feature branch. No PR merge, Vercel project/deployment, Supabase migration/write, or production configuration change.

### Vercel status (fresh check)
- Connected Vercel MCP team is `amir` / slug `amir-86ce`, Hobby plan; linkedProjects=[] and originConnections=[]. The integration is accessible, but there is still no project linked to Amir Shop.
- PR #27 contains the hosting config and owner runbook only. Vercel project creation/Preview deployment still awaits the user's explicit approval; no project created or deploy triggered.

### Next
1. Recheck CI on exact PR #28 repair head `474e6e752e6e5c219742f5642d559033b1fe4ce1`; inspect job logs if it fails and repair on the same feature branch.
2. If green, continue safe isolated engineering improvements on the existing stacked PR branches and keep the handoff doc refreshed.
3. Vercel Preview requires explicit owner authorization to create project `amir-shop`; never launch Production without separate approval.


### PR #28 regression-validator hardening (2026-12-06 UTC)
- Reviewed the PR #28 UI validator and strengthened it to assert the actual intended local filtering contract: case-insensitive trimmed search across brand/package/category/source item ID, exact category matching, private-vs-promoted state distinction, filtered/total count, and preventing re-review of promoted products.
- New feature-branch commit: `f5d7f9a36ca4154cb8052598803e704f0e340d41` ("Strengthen price draft search and filter regression checks").
- CI for this latest validator commit has not surfaced yet. The previous repair commit's CI run `47610899396` was in progress when checked; verify CI against the newest head before calling PR #28 green.
- This remains a narrow admin-only UI/validator change; no database, checkout, payment, deployment, or public catalog behavior changed.


## 42. Vercel Preview project created and branch deployment started (2026-12-06 UTC)

### Owner authorization and safe setup
- User explicitly authorized creating a Vercel project or site copy for testing and granting needed access, with the standing restrictions preserved: no PR merge, no live Supabase changes, no ownership changes, and no Production launch.
- Created Vercel project `amir-shop` under team `amir` (team ID `team_tHNvMb7pfb6P8uyznsaqboZn`, slug `amir-86ce`). Project ID `prj_snd0iIJKRNG4HyYb1fcooZL6Hkun`; GitHub repo linked: `ma32304298-droid/amir-shop`; production branch remains `main`. Creation was link-only, no automatic deployment.
- Project settings: Vite framework, pnpm frozen-lockfile install, `pnpm run build`, output `artifacts/amir-shop/dist/public`, root directory repo root. Team default Preview deployment protection includes Vercel SSO; user/team member sign-in may be required to view.

### Deployment safety and current Preview
- First deployment request explicitly set target=preview but Vercel API reported target=production and production alias; build was immediately canceled before completion. Deployment ID `dpl_Bqp8J3o3hCu6P21itZqDQvQ5ACYT`, state CANCELED. No Production release completed.
- Reissued deployment without target field (Vercel API contract defaults to Preview). Current deployment ID `dpl_6NJZoQGxgyrWGB3CiNMBRvy7pfLC`, URL `https://amir-shop-16z6fx4ck-amir-86ce.vercel.app`, target=null (Preview), source branch `feature/admin-price-draft-search-filter`, exact source SHA `f5d7f9a36ca4154cb8052598803e704f0e340d41`, state BUILDING at last check.
- Stable feature-branch Preview alias: `https://amir-shop-git-feature-admin-price-draft-search-filter-amir-86ce.vercel.app`. The default project alias `amir-shop-amir-86ce.vercel.app` belongs to production branch aliasing; do not use it as a claim that Production is deployed.
- No Production deployment completed, no PR merged, no Supabase migrations or writes performed. Follow up on the Preview build, inspect deployment logs and rendered pages, and record test results.

### CI
- Latest PR #28 head at time of Vercel deployment: `f5d7f9a36ca4154cb8052598803e704f0e340d41`; GitHub CI run `47610948962` was pending at last poll. Wait for completion and confirm exact-head build/E2E results.


### CI and Vercel build progress update
- GitHub CI run `47610948962` on exact PR #28 head `f5d7f9a36ca4154cb8052598803e704f0e340d41` completed successfully (run #315). The earlier JSX repair plus added search/filter regression assertions are now green.
- Vercel Preview deployment `dpl_6NJZoQGxgyrWGB3CiNMBRvy7pfLC` continues building from that exact feature branch/commit. Logs confirm Git clone, frozen pnpm install across all 9 workspace projects, and workspace typecheck started; final build status not yet reported.
- Vercel project Git integration may queue branch Preview deployments automatically after pushes. Only Preview deployments are intended; production branch is still `main`, and no new main commit or Production release was made.
