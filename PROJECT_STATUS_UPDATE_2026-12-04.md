# Amir Shop status update — 2026-12-04 17:05 UTC

This dated addendum supplements `PROJECT_STATUS.md` and the earlier 16:45 update.

## Current GitHub / PR #18
- PR #18 remains open, Draft, and unmerged: https://github.com/ma32304298-droid/amir-shop/pull/18
- Feature branch: `feature/user-confirmed-catalog-prices`
- Latest head after two follow-up commits: `30068a17ffe44147773ca8d7e10cc15c1304c105`
- Latest GitHub branch list confirms the branch is present and `main` remains at `ada2fbec26464251b6d98fe0fedb6f17169709bb`.
- CI run `47379359175` on `c59cea70...`: build/typecheck completed success; static/security validation steps completed success; Playwright job later ended cancelled during Chromium install; storefront browser tests were skipped. Thus CI is incomplete despite build/typecheck and static/security checks passing.
- No workflow run was returned for latest JSON-only commit `30068a17...`; latest head is not fully CI-verified.

## Follow-up category consistency
- Corrected private staging migration: `artifacts/amir-shop/supabase/migrations/20261204130000_correct_owner_price_draft_categories.sql`, commit `c59cea70d662d2581b925e3c92d2f9290bb4845d`.
- Updated `catalog/owner-approved-price-draft.json` in commit `30068a17ffe44147773ca8d7e10cc15c1304c105` so its 88 price entries use consistent categories:
  - PUBG UC packs `game_topup`
  - FC Mobile supplies/passes, Mobile Legends passes and Roblox Premium `game_subscription`
  - Telegram Premium and Discord Nitro `app_subscription`
- JSON parsed successfully after update and still contains 88 entries. USD→MRU prices were preserved; only category fields changed.
- These are draft catalog classifications, not proof of regional availability or approved supply.

## Safety / next
- No merge, live Supabase migration, production deployment, owner/account change, payment destination update, or public product activation.
- Next: inspect completion of run `47379359175`, get CI triggered for latest head, then investigate PR mergeability/base ancestry and perform code/schema review of admin staging workflow. Keep supplier, region, platform and fulfillment checks pending.


## Admin workflow design finding
- Reviewed current admin catalog page and private staging-table migration. The existing UI only manages public `catalog_products`; it has no draft catalog review screen.
- `catalog_price_drafts` has RLS enabled and all client roles revoked with no client-facing policy. Do not query it directly from the browser/admin client. A future review UI must use a tightly scoped server-side/admin-only operation and require all region/platform/supplier/fulfillment reviews before any public-product creation. No such endpoint or activation flow has been added in this phase.


## Admin price draft review work — 2026-12-04 16:50 UTC

- PR #18 latest head 30068a17ffe44147773ca8d7e10cc15c1304c105 CI run 47379564235 completed successfully, including Chromium installation and storefront Playwright tests.
- Created PR #19 Draft: https://github.com/ma32304298-droid/amir-shop/pull/19, branch feature/admin-price-draft-review, based on PR #18 head.
- Added admin-only list/review/promote RPC migration for private catalog_price_drafts. Review stores HTTPS evidence and requires region, platform, supplier, fulfillment, and fresh source verification. Promotion inserts a public catalog product inactive; it does not publish.
- Added static security validator and CI step. PR #19 workflow not yet returned at this update; pending verification.
- No live Supabase migration, product activation, merge, or deployment.
- Next: verify PR #19 CI, inspect SQL/RPC safety, then build an admin interface only after backend security review.

## PR #19 CI first pass — validator fix

- Initial run 47380113531: build still in progress at last poll; existing static validators passed; new private-draft validator failed, so Chromium/Playwright were skipped.
- Cause: validator's inactive-only SQL regex expected `active,` but migration's INSERT columns end with `active)`. Corrected the check to match the INSERT column list and false value.
- Fix commit: f42453b3ca15d759cd58e812e3a0a95fe170783e. Latest head CI has not yet returned.
- No live Supabase migration, merge, deployment or activation.

## Admin price review UI checkpoint

- PR #19 latest known head: `60a451563354dd16add3fff251f621c28bae63eb`, Draft/open/unmerged, mergeable=true.
- Added Arabic review screen `/admin/price-drafts`, admin sidebar link, typed RPC declarations, native datetime input, static UI validator, and CI invocation.
- Hardened RPC SQL: strict HTTPS pattern, null-safe status/slug validation; promotion still requires four verified statuses, complete evidence, fresh source, and inserts inactive public product.
- Earlier run `47380278689` passed full CI on `f42453b3...`, before UI/types/new validator/SQL hardening. Workflow lookup for latest head has not returned a new run; current changes remain pending CI.
- No Supabase live migration, merge, deployment, public promotion or activation.


## RLS performance cleanup checkpoint — PR #20

- Read-only Supabase advisor results: security/health checks complete, no findings; performance reports 10 duplicate permissive policies, 1 unindexed FK, 13 unused indexes.
- Confirmed `private.is_admin()` security-definer helper and profile column UPDATE grants limited to display_name/phone; role and is_admin cannot be client-updated.
- Created Draft PR #20 https://github.com/ma32304298-droid/amir-shop/pull/20 with migration consolidating duplicate policies while preserving active-only anon reads, owner scoped data, pending-only user order creation, and admin-only management. No grants widened.
- Static validator and CI step added. Latest CI not yet returned; controlled SQL migration test pending. Live Supabase untouched.
- Current live project has no Auth admin, no active payment destinations, and no live digital catalog products/staging table; store cannot be launched until owner setup and genuine supply/payment configuration.
