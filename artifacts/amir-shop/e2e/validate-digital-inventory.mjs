import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const migration = await readFile('../supabase/migrations/20261206100000_digital_inventory_keys.sql', 'utf8');
const types = await readFile('../src/lib/database.types.ts', 'utf8');
const app = await readFile('../src/App.tsx', 'utf8');
const adminLayout = await readFile('../src/components/admin-layout.tsx', 'utf8');
const page = await readFile('../src/pages/admin/inventory.tsx', 'utf8');
const shell = await readFile('../src/components/shell.tsx', 'utf8');
const ordersPage = await readFile('../src/pages/admin/orders.tsx', 'utf8');
const libraryPage = await readFile('../src/pages/digital-library.tsx', 'utf8');

assert.match(migration, /create table if not exists public\.digital_inventory_keys/i);
assert.match(migration, /enable row level security/i);
assert.match(migration, /private\.is_admin\(\)/i);
assert.match(migration, /key_fingerprint[^,]*unique|unique\s*\(\s*catalog_product_id\s*,\s*key_fingerprint\s*\)/i);
assert.match(migration, /for update skip locked/i, 'allocation must lock stock rows and avoid concurrent double sales');
assert.match(migration, /status not in \('paid', 'processing'\)/i, 'only paid/processing orders can receive digital codes');
assert.match(migration, /fulfillment_method_snapshot\s*<>\s*'digital_code'/i);
assert.match(migration, /order_deliveries/i, 'allocation must write to the existing private delivery record');
assert.match(migration, /revoke all on function public\.admin_fulfill_digital_code_order\(bigint\) from public, anon/i);
assert.match(migration, /grant execute on function public\.admin_fulfill_digital_code_order\(bigint\) to authenticated/i);
assert.match(migration, /jsonb_build_object\(\s*'status'.*'key_count'/is, 'RPC must return status/count, not plaintext keys');

assert.match(types, /digital_inventory_keys:/);
assert.match(types, /admin_fulfill_digital_code_order:/);
assert.match(app, /AdminInventory/);
assert.match(app, /\/admin\/inventory/);
assert.match(adminLayout, /\/admin\/inventory/);
assert.match(page, /crypto\.subtle\.digest/, 'bulk import must fingerprint keys before insertion');
assert.match(page, /admin_fulfill_digital_code_order/, 'admin page must use the atomic fulfillment RPC');
assert.doesNotMatch(page, /select\([^)]*key_value/, 'inventory listing must never fetch plaintext key values');
assert.match(ordersPage, /fulfillment_method_snapshot === 'digital_code'/, 'approved payment should attempt digital fulfillment automatically');
assert.match(ordersPage, /admin_fulfill_digital_code_order/, 'payment approval must call the atomic fulfillment RPC');
assert.match(app, /DigitalLibrary/);
assert.match(app, /\/library/);
assert.match(shell, /\/library/);
assert.match(libraryPage, /order_deliveries/);
assert.match(libraryPage, /eq\('status', 'delivered'\)/);
assert.match(libraryPage, /orders\.user_id/);
assert.match(libraryPage, /navigator\.clipboard\.writeText/);

console.log('Digital inventory RLS, atomic stock allocation, paid-order gate, protected delivery, and admin route verified.');
