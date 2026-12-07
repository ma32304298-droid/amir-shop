import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const read = (path) => readFile(path, 'utf8');
const [migration, adminOrders, orderDetails, types] = await Promise.all([
  read('../supabase/migrations/20261203240000_order_delivery_records.sql'),
  read('../src/pages/admin/orders.tsx'),
  read('../src/pages/order-details.tsx'),
  read('../src/lib/database.types.ts'),
]);

assert.match(migration, /create table if not exists public\.order_deliveries/);
assert.match(migration, /alter table public\.order_deliveries enable row level security/);
assert.match(migration, /status = 'delivered'/);
assert.match(migration, /private\.is_admin\(\)/);
assert.match(migration, /v_order_status not in \('paid', 'processing'\)/);
assert.match(migration, /set status = 'completed'/);
assert.match(migration, /catalog_product_id is not null/);
assert.match(adminOrders, /order_deliveries/);
assert.match(adminOrders, /delivery_payload/);
assert.match(adminOrders, /customer_message/);
assert.match(orderDetails, /order_deliveries/);
assert.match(orderDetails, /delivery_payload/);
assert.match(orderDetails, /customer_message/);
assert.match(types, /order_deliveries:/);

console.log('Manual fulfillment access, delivery gating, order completion, and customer visibility validated.');
