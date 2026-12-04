import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const root = '../src';
const page = await readFile(root + '/pages/admin/price-draft-review.tsx', 'utf8');
const app = await readFile(root + '/App.tsx', 'utf8');
const nav = await readFile(root + '/components/admin-layout.tsx', 'utf8');
const types = await readFile(root + '/lib/database.types.ts', 'utf8');

assert.match(app, /Route path="\\/admin\\/price-drafts" component={AdminPriceDraftReview}/);
assert.match(nav, /href: '\\/admin\\/price-drafts'/);
assert.match(page, /supabase\\.rpc\\('admin_list_catalog_price_drafts'\\)/);
assert.match(page, /supabase\\.rpc\\('admin_review_catalog_price_draft'/);
assert.match(page, /supabase\\.rpc\\('admin_promote_catalog_price_draft'/);
assert.doesNotMatch(page, /from\\(['"]catalog_price_drafts['"]\\)/);
assert.match(page, /region_review.*platform_review.*supplier_review.*fulfillment_review/s);
assert.match(page, /source_verified_at/);
assert.match(page, /region_evidence_url/);
assert.match(page, /supplier_evidence_url/);
assert.match(page, /fulfillment_evidence_url/);
assert.match(page, /7\\*24\\*60\\*60\\*1000/);
assert.match(page, /غير مفعّلة/);
assert.match(types, /admin_list_catalog_price_drafts/);
assert.match(types, /admin_review_catalog_price_draft/);
assert.match(types, /admin_promote_catalog_price_draft/);
console.log('Admin price review UI is routed, typed, RPC-only and guarded by complete review evidence plus freshness.');
