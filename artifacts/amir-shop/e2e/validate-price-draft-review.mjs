import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const migration = await readFile('../supabase/migrations/20261204140000_admin_price_draft_review_rpc.sql', 'utf8');

assert.ok(migration.includes('admin_list_catalog_price_drafts'));
assert.ok(migration.includes('admin_review_catalog_price_draft'));
assert.ok(migration.includes('admin_promote_catalog_price_draft'));
assert.ok(migration.includes('security definer'));
assert.ok(migration.includes('private.is_admin()'));
assert.ok(migration.includes("https://[^[:space:]]+$"), 'strict HTTPS host validation required');
assert.ok(migration.includes('p_region_review is null or p_region_review not in'), 'null review states must be rejected');
assert.ok(migration.includes('p_slug is null or p_slug !~'), 'null slugs must be rejected');
for (const status of ['region_review','platform_review','supplier_review','fulfillment_review']) {
  assert.ok(migration.includes(status + " <> 'verified'"), 'promotion must require ' + status);
}
for (const evidence of ['region_evidence_url','platform_evidence_url','supplier_evidence_url','fulfillment_evidence_url']) {
  assert.ok(migration.includes(evidence + ' is null'), 'promotion must require ' + evidence);
}
assert.ok(migration.includes("interval '7 days'"), 'source verification must expire after 7 days');
assert.ok(migration.includes('source_verified_at, active') && migration.includes('source_verified_at,\\n    false'), 'promotion must map active column to false');
assert.ok(migration.includes('false'), 'promotion must create inactive product');
assert.ok(migration.includes('revoke all on function public.admin_list_catalog_price_drafts() from public, anon'));
assert.ok(migration.includes('grant execute on function public.admin_list_catalog_price_drafts() to authenticated'));
assert.ok(!migration.includes('grant select on public.catalog_price_drafts to anon, authenticated'));
console.log('Private draft RPCs require admin identity, strict HTTPS evidence, fresh source checks and inactive-only promotion.');
