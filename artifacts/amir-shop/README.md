# Amir Shop — Mauritania digital store

Arabic-first storefront for approved game top-ups and digital products in Mauritania. Prices are displayed in **MRU (new ouguiya)** only. Orders and payment proofs are manually reviewed; the app must not invent prices or payment receiver details.

## Project

- Frontend: React 18, Vite, TypeScript, Tailwind CSS, Wouter.
- Backend services: Supabase Auth, PostgreSQL, RLS, private payment-proof storage.
- Main product scope: PUBG Mobile, Free Fire, eFootball, FC Mobile; approved game/app subscriptions and digital gift codes as catalog entries are verified.
- Payment channels: Bankily, Masrivi, Sedad, Binance — only after real receiving accounts are configured by the owner.
- Admin routes: `/admin`, `/admin/bootstrap`, `/admin/dashboard`, `/admin/games`, `/admin/packages`, `/admin/orders`, `/admin/payments`, `/admin/customers`.

## Local development

From this folder:

```sh
pnpm install --frozen-lockfile
pnpm run typecheck
pnpm run build
pnpm run dev
```

Required frontend environment values:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Use the Supabase project’s public URL and anon/publishable key only. Never place service-role keys, database passwords, bootstrap secrets, or private API keys in frontend environment variables or commit them.

## Store launch checklist — do not enable sales before all are true

1. Confirm the deployed frontend environment uses the correct Supabase project and public anon key.
2. Register/sign in using the fixed owner email configured in the bootstrap page, complete Supabase email verification, then activate the first-admin role through `/admin/bootstrap`. The database independently checks `auth.uid()`, the confirmed Auth email, and that no admin already exists; it serializes concurrent attempts and permanently closes bootstrap after activation. No plaintext bootstrap token is required or stored.
3. Verify that the owner/admin profile has the expected role and can access the admin workspace; confirm a non-admin is denied.
4. Add only official, region-eligible products and packages. Each package must have a verified MRU integer price and active state. Do not convert USD or infer prices.
5. Configure real payment methods and owner-controlled receiver accounts/QRs. Confirm every displayed receiver detail against the owner’s actual account.
6. Test checkout with a controlled test order and no real transfer first. Verify order price snapshot, owner-only order access, private proof upload, and admin proof review.
7. Verify customer order history and order detail pages for a signed-in customer, and confirm one customer cannot access another customer's order or proof.
8. Configure an owned email domain and sender verification before transactional email is activated.
9. Review the deployment, mobile RTL layout, and production security policies. Deploy only after owner approval.

## Current readiness note

The connected database currently has no real package catalog, payment receiver accounts, payment-method configuration, Auth users, or admin profiles, so checkout and admin sales workflows are not ready until the owner completes setup and configures verified values. No demo payment accounts, placeholder prices, or synthetic customer/order records should be added to production.

## CI

GitHub Actions validates build/typecheck, MRU-only pricing, the inactive workflow template, and browser smoke/accessibility tests. Pull requests remain unmerged and deployment is not automatic from this document.
