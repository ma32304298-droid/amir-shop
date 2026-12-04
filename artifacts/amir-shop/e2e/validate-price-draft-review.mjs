import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const migration = await readFile('../supabase/migrations/20261204140000_admin_price_draft_review_rpc.sql', 'utf8');

assert.match(migration, /alter table public\.catalog_price_drafts[\s\S]*add column if not exists region_evidence_url/);
assert.match(migration, /create or replace function public\.admin_list_catalog_price_drafts\(\)[\s\S]*security definer[\s\S]*private\.is_admin\(\)/);
assert.match(migration, /create or replace function public\.admin_review_catalog_price_draft[\s\S]*security definer[\s\S]*private\.is_admin\(\)/);
assert.match(migration, /create or replace function public\.admin_promote_catalog_price_draft[\s\S]*security definer[\s\S]*private\.is_admin\(\)/);
assert.match(migration, /region_review <> 'verified'/);
assert.match(migration, /platform_review <> 'verified'/);
assert.match(migration, /supplier_review <> 'verified'/);
assert.match(migration, /fulfillment_review <> 'verified'/);
assert.match(migration, /source_verified_at < now\(\) - interval '7 days'/);
assert.match(migration, /region_evidence_url is null/);
assert.match(migration, /platform_evidence_url is null/);
assert.match(migration, /supplier_evidence_url is null/);
assert.match(migration, /fulfillment_evidence_url is null/);
assert.match(migration, /source_verified_at, active\s*\)\s*values[\s\S]*false/);
assert.match(migration, /revoke all on function public\.admin_list_catalog_price_drafts\(\) from public, anon/);
assert.match(migration, /grant execute on function public\.admin_list_catalog_price_drafts\(\) to authenticated/);
assert.match(migration, /grant execute on function public\.admin_promote_catalog_price_draft\(bigint,text,text,text\) to authenticated/);
assert.doesNotMatch(migration, /grant select on public\.catalog_price_drafts to anon, authenticated/);

assert.ok(migration.includes("!~ '^https://[^[:space:]]+
"),'HTTPS URL validation must reject whitespace/empty host');\nassert.ok(migration.includes('p_region_review is null or p_region_review not in'),'RPC must reject null review states');\nassert.ok(migration.includes('p_slug is null or p_slug !~'),'RPC must reject null slugs');\n\nconsole.log('Private draft RPCs require admin identity, strict HTTPS evidence, fresh source checks and inactive-only promotion.');
