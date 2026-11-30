# Amir Shop browser tests

## What is covered
- Storefront home page and Arabic metadata.
- Mocked game catalog renders all four supported games.
- Mobile menu navigates to the account page.
- Language control switches the document language/direction.

Tests intercept Supabase REST calls and use fixture data. They never access the production Supabase project or submit real orders.

## Run locally
From the repository root:

```sh
pnpm install --frozen-lockfile
cd artifacts/amir-shop/e2e
npm install --no-save --package-lock=false @playwright/test@1.56.1
npx playwright install chromium
npm run validate:workflow
npm test
```

The test package is isolated from the PNPM workspace lockfile. CI uses Ubuntu 24.04 for the pinned Playwright version.

## Run CI manually
Open GitHub Actions → **CI** → **Run workflow**, select branch `feature/catalog-pricing-and-products`, then run. The workflow executes the build/typecheck, n8n template validation, and browser tests; the Playwright report is uploaded as an artifact when available.
