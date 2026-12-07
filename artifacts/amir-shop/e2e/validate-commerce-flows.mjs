import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const [sql, migration] = await Promise.all([
  readFile('sql/verify-commerce-flows.sql', 'utf8'),
  readFile('../supabase/migrations/20261203230000_secure_payment_proof_submission.sql', 'utf8'),
]);
assert.match(sql, /CI_LEGACY_ORDER/);\nassert.match(sql, /Roblox/);\nassert.match(sql, /Approved-game scope guard allowed an unapproved active game/);\nassert.match(sql, /Approved-game scope guard allowed an unapproved game product/);
assert.match(sql, /request\.jwt\.claim\.sub/);
assert.match(sql, /total_amount <> 100/);
assert.match(sql, /status <> 'paid'/);
assert.match(sql, /admin_fulfill_digital_code_order/);
assert.match(sql, /CI-TEST-ONLY-KEY-123/);
assert.match(sql, /already_delivered/);
assert.match(sql, /inventory_count <> 0/);
assert.match(migration, /from storage\.objects so[\s\S]*so\.bucket_id = 'payment-proofs'[\s\S]*so\.name = new\.proof_url/i);
assert.match(migration, /so\.owner_id = auth\.uid\(\)::text or so\.owner = auth\.uid\(\)/i);
assert.match(migration, /Payment proof file must exist in the private bucket and belong to the authenticated user/);
console.log('Integration fixture covers server-priced orders, proof file ownership, admin review and idempotent private code fulfillment.');
