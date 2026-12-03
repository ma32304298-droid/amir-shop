import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const migration = await readFile('../supabase/migrations/20261203270000_payment_account_destination_guard.sql', 'utf8');
const admin = await readFile('../src/pages/admin/payments.tsx', 'utf8');

assert.match(migration, /payment_accounts_active_requires_destination/i);
assert.match(migration, /nullif\(btrim\(coalesce\(account_number/i);
assert.match(migration, /nullif\(btrim\(coalesce\(qr_image/i);
assert.match(migration, /qr_image.*https/i);
assert.match(admin, /أدخل رقم الحساب أو رابط QR قبل تفعيل الحساب/);
assert.match(admin, /https:/);

console.log('Active payment accounts require a valid customer payment destination.');
