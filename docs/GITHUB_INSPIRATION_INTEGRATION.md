# Amir Shop — GitHub inspiration integration plan

Last updated: 2026-11-30

This plan translates the useful product and engineering patterns from the reviewed public repositories into Amir Shop's existing React 18 + Vite + TypeScript + Tailwind + Supabase application. It is **not** a plan to import or merge those repositories wholesale.

## Integration map

| Reference project | Patterns to adapt | Amir Shop implementation target | Restrictions |
|---|---|---|---|
| falcolee/e-commerce-dashboard | Admin navigation, product/order/customer tables, filters, role-aware screens | Admin workspace, catalog and order management | Rebuild with the existing stack; enforce authorization in Supabase/RLS, not only in the UI |
| shadcndashboard/shadcndashboard | Responsive data tables, forms, empty states, dark dashboard components | Consistent admin UI components | Do not replace React 18/Vite or upgrade Tailwind as part of a visual component adaptation |
| rainyDayssss/cube-store | Server-authoritative checkout, immutable price snapshots, idempotent order handling, tests | Order lifecycle and checkout hardening | Do not import its seed admin credentials or run its migrations against Amir Shop |
| TailAdmin/free-react-tailwind-admin-dashboard | Analytics cards, chart layouts, responsive dashboard patterns | Admin analytics and reporting | Adapt components; do not replace the current stack |
| masondevx/orbynadmin | Useful e-commerce admin information architecture: customers, coupons, invoices, CRM-like views | Customer support, discount management and operational views where justified | Avoid irrelevant inventory/warehouse features for digital products |
| Adminiumjs/ecommerce-storefront | Search, sorting, filtering, product detail and order tracking UX patterns | Customer catalog and order journey | AGPL-3.0 and platform dependency: use as a behavioral reference only; do not copy its source code |

## Delivery phases

### Phase 1 — Admin overview and visual foundation
- [x] Replace the basic admin overview with an Arabic RTL analytics dashboard.
- [x] Add live counts for orders, pending/completed orders, games and packages.
- [x] Add a seven-day completed-sales chart based only on completed MRU orders.
- [x] Add quick links to orders, games, packages and payment configuration.
- [ ] Run typecheck/build and review the dashboard against real staging data.

### Phase 2 — Catalog and customer experience
- [ ] Improve catalog search, category navigation, sorting and filters without inventing unavailable SKUs or prices.
- [ ] Add product detail presentation for verified digital products only.
- [ ] Keep subscriptions, memberships and gift cards unavailable until regional availability, source and pricing are verified.
- [x] Improve customer order tracking with owner-scoped order details, payment-proof status, and a visual status timeline using existing order data.

### Phase 3 — Admin operations
- [x] Upgrade order tables with searchable order/player/WhatsApp/game/package matching, status summaries, pagination and refresh; preserve existing proof-review and status-update controls. Date-range filtering remains a follow-up.
- [ ] Add customer lookup/support views using only authorized data.
- [ ] Add coupon/discount support only after server-side validation and immutable order-price snapshots are designed.
- [ ] Add operational audit events for privileged changes; never expose private proof URLs publicly.

### Phase 4 — Reliability and security
- [ ] Add tests for checkout, price snapshots, proof ownership, status transitions and role boundaries.
- [ ] Verify RLS policies and storage privacy in staging before production migration.
- [ ] Review and constrain the one-time first-admin bootstrap function after owner-controlled setup.
- [ ] Keep payment automation and the Android notification companion deferred; launch payments remain manual until a trustworthy official integration is approved.

### Current follow-up implementation
- Added game management search, active/inactive summaries, refresh and pagination; replaced destructive game deletion with soft deactivation so historical order references remain intact.
- Fixed the Arabic chart locale import and added a dashboard shortcut to customer management.
- Extended the existing orders page with searchable order/player/WhatsApp/game/package matching, status summaries, pagination, and refresh; existing proof review and status-update controls remain in place.
- Extended the existing package catalog with game filtering, search, active/inactive summaries, pagination, and refresh; the existing USD-to-MRU calculation (fixed 1 USD = 50 MRU) and soft-deactivation behavior are unchanged.
- Added `artifacts/amir-shop/src/pages/admin/customers.tsx` as a native React/Wouter/Supabase page rather than importing a separate dashboard framework.
- Added `/orders/:id` customer order details with a lookup constrained by both order ID and the authenticated user ID; added links from the order list.
- Displayed payment method and proof-review status without exposing private proof file paths or signed URLs to customers.
- Reduced the customer order-list query to the fields actually displayed; WhatsApp values are no longer fetched by that page.
- Registered `/admin/customers` and added it to the existing responsive admin navigation.
- Customer summaries are derived only from existing orders; no customer table, migration, write operation, coupon balance, or new personal-data collection was introduced.
- This feature branch is based on `feature/catalog-pricing-and-products`; review it together with PR #2's pending base changes before merge.

## Non-negotiable compatibility and safety rules

- Keep the current React 18 + Vite + TypeScript + Tailwind architecture.
- Keep Arabic RTL and mobile-first behavior; do not replace the storefront with a different framework.
- Do not copy source code from the AGPL-3.0 Adminium project. Respect each reference repository's license and attribution requirements.
- Never import demo credentials, default administrator accounts, seeded products or sample prices.
- Preserve existing Supabase data, historical orders and payment-proof objects.
- Do not run migrations against production, merge pull requests or deploy without a separate review.
- Never display fabricated products, regional availability, receiving account details or prices.
