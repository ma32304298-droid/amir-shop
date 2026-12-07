import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const sql = await readFile('../supabase/migrations/20261206150000_payment_method_public_columns.sql', 'utf8');
assert.match(sql, /revoke select on public\.payment_methods from public, anon, authenticated/i);
assert.match(sql, /grant select \(id, code, name, active\) on public\.payment_methods to anon, authenticated/i);
assert.match(sql, /account_info is[\s\S]*not exposed/i);
console.log('Legacy payment-method account_info is not exposed to public/authenticated readers.');
