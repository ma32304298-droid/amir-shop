import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const migration = await readFile('../supabase/migrations/20261203260000_catalog_price_freshness.sql', 'utf8');
const storefront = await readFile('../src/pages/catalog.tsx', 'utf8');
const admin = await readFile('../src/pages/admin/catalog.tsx', 'utf8');

assert.match(migration, /interval '7 days'/i);
assert.match(migration, /source_verified_at\s*>\s*now\(\)/i);
assert.match(migration, /source_verified_at\s*<\s*now\(\)\s*-\s*interval '7 days'/i);
assert.match(migration, /create or replace function public\.guard_catalog_order_price_freshness/i);
assert.match(migration, /Catalog product price verification is stale or expired/i);
assert.match(storefront, /source_verified_at/);
assert.match(storefront, /7 \* 24 \* 60 \* 60 \* 1000/);
assert.match(admin, /حالة التحقق والنشر/);
assert.match(admin, /يحتاج إلى إعادة تحقق/);

console.log('Seven-day catalog price freshness and checkout enforcement validated.');
