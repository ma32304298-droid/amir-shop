# Amir Shop — GitHub inspiration integration plan

Last updated: 2026-11-30

This plan translates the useful product and engineering patterns from the reviewed public repositories into Amir Shop's existing React 18 + Vite + TypeScript + Tailwind + Supabase application. It is **not** a plan to import or merge those repositories wholesale.

## Integration map

| Reference project | Patterns to adapt | Amir Shop implementation target | Restrictions |
|---|---|---|---|
| falcolee/e-commerce-dashboard | Admin navigation, product/order/customer tables, filters, role-aware screens | Admin workspace, catalog and order management | Rebuild with the existing stack; enforce authorization in Supabase/RLS, not only in the UI |
| shadcndashboard/shadcndashboard | Responsive data tables, forms, empty states, dark dashboard components | Consistent admin UI components | Do not replace React 18/Vite or upgrade Tailwind as part of a visual component adaptation |
| dequelabs/axe-core + `@axe-core/playwright` | WCAG automated accessibility checks embedded in browser tests | CI accessibility smoke audit for storefront | Use the official package; automated coverage is partial and must be supplemented by manual keyboard/screen-reader checks; MPL-2.0 |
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
- [x] Add automated axe accessibility smoke test (serious/critical WCAG A/AA violations gate CI; full run pending).

### Phase 2 — Catalog and customer experience
- [ ] Improve catalog search, category navigation, sorting and filters without inventing unavailable SKUs or prices.
- [ ] Add product detail presentation for verified digital products only.
- [ ] Keep subscriptions, memberships and gift cards unavailable until regional availability, source and pricing are verified.
- [ ] Improve customer order tracking and clear status history using existing order data.

### Phase 3 — Admin operations
- [ ] Upgrade order tables with search, date/status filters, pagination and safe detail views.
- [ ] Add customer lookup/support views using only authorized data.
- [ ] Add coupon/discount support only after server-side validation and immutable order-price snapshots are designed.
- [ ] Add operational audit events for privileged changes; never expose private proof URLs publicly.

### Phase 4 — Reliability and security
- [ ] Add tests for checkout, price snapshots, proof ownership, status transitions and role boundaries.
- [ ] Verify RLS policies and storage privacy in staging before production migration.
- [ ] Review and constrain the one-time first-admin bootstrap function after owner-controlled setup.
- [ ] Keep payment automation and the Android notification companion deferred; launch payments remain manual until a trustworthy official integration is approved.

## Non-negotiable compatibility and safety rules

- Keep the current React 18 + Vite + TypeScript + Tailwind architecture.
- Keep Arabic RTL and mobile-first behavior; do not replace the storefront with a different framework.
- Do not copy source code from the AGPL-3.0 Adminium project. Respect each reference repository's license and attribution requirements.
- Never import demo credentials, default administrator accounts, seeded products or sample prices.
- Preserve existing Supabase data, historical orders and payment-proof objects.
- Do not run migrations against production, merge pull requests or deploy without a separate review.
- Never display fabricated products, regional availability, receiving account details or prices.


## Additional high-star projects reviewed (2026-12-01)

| Project | Approx. GitHub stars | License | Proposed use | Decision |
|---|---:|---|---|---|
| `vitest-dev/vitest` | 17.4k | MIT | Add unit tests for pure business rules (MRU pricing, package validation, status transitions) alongside Playwright E2E | Recommended next testing layer; installation requires lockfile/catalog update and CI validation |
| `vite-pwa/vite-plugin-pwa` | 4.3k | MIT | Installable Android-friendly PWA, app icon/manifest, offline shell and static asset caching | Strong feature candidate, but defer caching until service-worker rules explicitly exclude Supabase auth/API, checkout, payment proofs, and personalized order pages |
| `dequelabs/axe-core` + `@axe-core/playwright` | 7.9k engine stars | MPL-2.0 | Automated accessibility smoke tests | Integrated in isolated E2E CI; no source code copied |

The app already includes popular components/tools from the existing stack (TanStack Query, React Hook Form, Zod, Lucide, Recharts, Wouter, and i18next); avoid adding overlapping packages. Stars are a signal of adoption, not a guarantee of quality. Verify exact current stars, release/compatibility, license and lockfile before adopting any new dependency.
