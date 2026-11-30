# Amir Shop — Catalog research baseline

Last reviewed: 2026-11-30

## Pricing policy
- Store currency is MRU only.
- Base conversion configured by the owner: USD 1 = MRU 50.
- Formula: `MRU = ceil(official_USD_price * 50)`.
- Keep source currency, source region, source URL, verification timestamp, and package SKU in internal catalog metadata.
- Never publish a package price where the official price is unavailable for the relevant region or where the package is not confirmed for sale.
- Do not expose USD or the exchange-rate rule in the customer storefront.
- Conversion is a baseline only; do not silently add supplier margin or fees. Any margin must be an explicit admin setting and clearly audited.

## Verified official catalog references

### PUBG Mobile
- Midasbuy identifies itself as Tencent's official overseas top-up platform and says PUBG MOBILE purchases are credited directly to the player account.
- Official product tiers and prices are region-dependent; select the target region before importing.
- Source: https://www.midasbuy.com/midasbuy/bt/buy/pubgm
- Source/help: https://cdn.midasbuy.com/oversea_web/faq/faq.html
- Do not import a third-party reseller's price as an official Midasbuy price.

### Free Fire
- Garena's official support documents Weekly Membership Lite (7 days), Weekly Membership (7 days), and Monthly Membership (30 days), with daily rewards and first-purchase bonus conditions.
- Membership names, reward quantities, eligibility and prices can vary by region. Verify in the official regional Garena store before publishing.
- Source: https://support-freefiresg.garena.com/bd/articles/bd_weekly_monthly_membership
- Official store entry: https://store.garena.com/

### eFootball
- Konami's official notice published 2026-10-16 and updated 2026-10-22 lists new coin quantities for the relevant console store: 100, 300, 500, 1,000, 2,000, 3,000, 5,000, 10,000 and 15,000 coins (with paid/free breakdowns).
- Konami explicitly says sales prices differ by country/region. Quantities are verified; do not invent a universal USD price.
- Official source: https://www.konami.com/efootball/en/topic/news/6015
- Mobile product bundles are platform-specific; verify the target mobile storefront separately before creating SKUs.

### EA SPORTS FC Mobile
- EA's official help says FC Points and Silver are purchased in-game, via EA SPORTS FC Mobile Webstore, or approved payment providers; availability depends on country.
- EA's US webstore currently lists FC Points offers, but US prices must not be presented as Mauritanian prices.
- Sources: https://help.ea.com/en/articles/ea-sports-fc/fc-mobile/fc-mobile-points-and-silver/
- https://store.fcm.ea.com/en-us/easports-fcmobile/

## Application subscriptions and gift cards
- Do not list a subscription as purchasable until its official product page, supported country/region, term length, SKU and price have been verified.
- Google Play gift cards are country-specific; Google publishes supported countries and denominations. Mauritania must not be assumed supported.
- Source: https://support.google.com/googleplay/answer/3422734?hl=en

## Catalog implementation requirements
Each SKU should carry: game/app, category, product type, display name (Arabic), amount/term, platform, region, official source URL, source price, source currency, MRU price, verification timestamp, active flag, stock/delivery method, sort order, and optional promotional badge.
Admin must be able to deactivate stale SKUs and update source price/FX rate without changing historical order totals.


## Mauritania regional availability audit (2026-11-30)

**Result: no customer SKU or price is approved from this research.** The official pages found are regional and do not confirm a Mauritania/MRU checkout.

### PUBG Mobile
- Midasbuy is the official overseas top-up platform; the official FAQ instructs users to select their country/region before viewing products and payment methods.
- Regional official pages show different currency/tiers: Senegal (XOF) and Cameroon (XAF) are examples. Those prices must not be copied into Amir Shop or converted into MRU as if they were Mauritania prices.
- No publicly indexed Mauritania `mr` regional product page was confirmed during this review. Keep packages unavailable until the owner verifies the region/product/price inside the official Midasbuy flow.
- Sources: https://www.midasbuy.com/midasbuy/sn/buy/pubgm ; https://www.midasbuy.com/midasbuy/cm/buy/pubgm ; https://cdn.midasbuy.com/oversea_web/faq/faq.html

### Free Fire
- Garena states that diamonds should be purchased only through official PagoStore or the in-game store, and that country, payment method, and prices vary by region.
- PagoStore has a country/region selector; no Mauritania-specific official SKU/price was verified in this review. Do not assume a LATAM option is valid for Mauritania without checking the account region.
- Sources: https://pagostore.garena.com/ ; https://ffsoporte.garena.com/hc/es-419/articles/360031231652--D%C3%B3nde-puedo-comprar-diamantes ; https://ffsoporte.garena.com/hc/es-419/articles/51312593444505-C%C3%B3mo-evitar-estafas-en-Free-Fire

### eFootball Mobile
- Official October 2026 coin quantities are verified: 100, 300, 500, 1,000, 2,000, 3,000, 5,000, 10,000, and 15,000 coins (with paid/free breakdowns in the official notice).
- Konami explicitly states sale prices vary by country/region and directs users to check in-game. No Mauritania/MRU price was verified. Quantities may be documented, but packages remain unavailable for purchase until the local price/region is confirmed.
- Source: https://www.konami.com/efootball/ar/topic/news/6017

### EA SPORTS FC Mobile
- The official EA/CODA webstore regional page for Morocco (`ar-ma`) displays MAD prices and current bundles. Morocco is not Mauritania; do not convert those offers into MRU or publish them as local prices.
- No Mauritania-specific official store page or MRU price was confirmed.
- Source: https://store.fcm.ea.com/ar-ma/easports-fcmobile

### Subscriptions and gift cards
- No official Mauritania SKU, supported country, term, or MRU price was verified for app subscriptions or gift cards. Keep these categories in coming-soon state.

**Catalog decision:** leave the production catalog empty/disabled. Continue only with official-region verification or owner-provided supplier evidence; never fabricate local prices.
