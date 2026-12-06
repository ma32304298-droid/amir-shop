import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const root='../src';
const page=await readFile(root+'/pages/admin/price-draft-review.tsx','utf8');
const app=await readFile(root+'/App.tsx','utf8');
const nav=await readFile(root+'/components/admin-layout.tsx','utf8');
const types=await readFile(root+'/lib/database.types.ts','utf8');
assert.ok(app.includes('Route path="/admin/price-drafts" component={AdminPriceDraftReview}'));
assert.ok(nav.includes("href: '/admin/price-drafts'"));
assert.ok(page.includes("supabase.rpc('admin_list_catalog_price_drafts')"));
assert.ok(page.includes("supabase.rpc('admin_review_catalog_price_draft'"));
assert.ok(page.includes("supabase.rpc('admin_promote_catalog_price_draft'"));
assert.ok(!page.includes("from('catalog_price_drafts')"),'browser must not query private staging table directly');
for(const value of ['region_review','platform_review','supplier_review','fulfillment_review','source_verified_at','region_evidence_url','supplier_evidence_url','fulfillment_evidence_url','غير مفعّلة']) assert.ok(page.includes(value),'UI missing review guard: '+value);
assert.ok(page.includes('7*24*60*60*1000'),'UI must require fresh source evidence');
for(const value of ['admin_list_catalog_price_drafts','admin_review_catalog_price_draft','admin_promote_catalog_price_draft']) assert.ok(types.includes(value),'database types missing RPC '+value);
console.log('Admin price review UI is routed, typed, RPC-only and guarded by complete review evidence plus freshness.');

// Promotion must persist the current form state first; otherwise the server promotes stale saved evidence.
const promoteBody=page.match(/const promote=async\(\)=>\{([\s\S]*?)\};\nconst textField/);
assert.ok(promoteBody,'Promotion handler must remain explicitly testable');
assert.ok(promoteBody[1].includes('await persistReview()'),'Promotion must save current review form to the private staging record before invoking the promote RPC');


// Admin draft inventory must be searchable and filterable so a large private price list remains reviewable.
for(const value of ['draftSearch','draftCategoryFilter','draftStateFilter','visibleDrafts','لا توجد مسودات تطابق البحث']) assert.ok(page.includes(value),'Admin draft list missing usability feature: '+value);

// Search should be case-insensitive and include brand/package/category/source item ID.
assert.ok(page.includes('draftSearch.trim().toLowerCase()'),'Search should normalize whitespace and case');
assert.ok(page.includes('[d.brand,d.package_label,d.category,String(d.source_list_item)]'),'Search must cover the key inventory fields');
// Category/state filters and result count must remain local and distinguish private drafts from promoted inactive products.
assert.ok(page.includes("d.category===draftCategoryFilter"),'Category filter should match the selected category');
assert.ok(page.includes("draftStateFilter==='promoted'?Boolean(d.public_product_id):!d.public_product_id"),'State filter should distinguish promoted items from private drafts');
assert.ok(page.includes('visibleDrafts.length')&&page.includes('drafts.length'),'Show filtered and total result counts');
assert.ok(page.includes('disabled={Boolean(d.public_product_id)}'),'Promoted products should not be re-reviewed as private drafts');
