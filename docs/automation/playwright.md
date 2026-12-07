# Amir Shop browser tests

## What is covered
- Storefront home page and Arabic metadata.
- Mocked game catalog renders all four supported games.
- Mobile menu navigates to the account page.
- Language control switches the document language/direction.
- Game detail shows a safe empty state with no purchase links when no verified MRU packages are active.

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

## Run CI
While PR #2 is open, new commits on the PR branch trigger the CI workflow automatically. Manual **Run workflow** is available only after the `workflow_dispatch` event is present on the repository's default branch. After that, select branch `feature/catalog-pricing-and-products`; the workflow runs build/typecheck, n8n template validation, and browser tests, then uploads the Playwright report.


## Accessibility smoke audit
- CI installs pinned `@axe-core/playwright` in the isolated E2E folder only (no production dependencies or PNPM lockfile changes).
- The storefront smoke test runs axe against WCAG 2.0/2.1 A/AA tags and fails on serious/critical violations. Automated checks do not replace manual keyboard, screen-reader, contrast, or mobile usability review.
- Reference: `dequelabs/axe-core` (about 7.9k GitHub stars; MPL-2.0) and official `@axe-core/playwright` integration. We use the package, not copied repository source.
