import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const sql = await readFile('../supabase/migrations/20261206130000_normalize_order_status_constraints.sql', 'utf8');
assert.match(sql, /drop constraint if exists orders_status_check/i);
assert.match(sql, /drop constraint if exists chk_order_status/i);
assert.match(sql, /add constraint orders_status_check[\s\S]*'pending'[\s\S]*'paid'[\s\S]*'processing'[\s\S]*'completed'[\s\S]*'rejected'[\s\S]*'cancelled'/i);
assert.match(sql, /p\.is_admin is true or p\.role = 'admin'/i);
assert.match(sql, /revoke all on function private\.is_admin\(\) from public, anon/i);
assert.match(sql, /grant execute on function private\.is_admin\(\) to authenticated/i);
console.log('Order rejection status and database admin-role checks are normalized.');
