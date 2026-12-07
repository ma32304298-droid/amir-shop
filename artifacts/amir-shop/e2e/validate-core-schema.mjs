import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const sql = await readFile('../supabase/migrations/20261130190000_core_schema.sql', 'utf8');
for (const table of ['profiles','games','packages','orders','payment_methods','payment_accounts','payment_proofs','app_settings','settings','notifications','coupons','audit_logs','admin_bootstrap_tokens']) {
  assert.ok(sql.includes('create table public.' + table + ' ('), 'Missing core table: ' + table);
}
for (const policy of ['Users create own orders','Users view own orders','Users add proofs','Users view own proofs','Storefront reads active games','Storefront reads active packages']) {
  assert.ok(sql.includes('"' + policy + '"'), 'Missing core policy: ' + policy);
}
assert.match(sql, /references auth\.users\(id\)/i);
assert.match(sql, /references public\.profiles\(user_id\)/i);
assert.match(sql, /user_id = \(select auth\.uid\(\)\)/i);
assert.match(sql, /select private\.is_admin\(\)/i);
assert.match(sql, /payment-proofs', 'payment-proofs', false/i);
assert.match(sql, /Users upload own payment proofs/i);
assert.match(sql, /Users view own payment proofs/i);
assert.match(sql, /dollar_rate numeric not null default 50/i);
assert.match(sql, /insert into public\.games[\s\S]*PUBG Mobile[\s\S]*Free Fire[\s\S]*eFootball[\s\S]*EA FC Mobile/i);
assert.match(sql, /on_auth_user_created[\s\S]*after insert on auth\.users/i);
assert.match(sql, /create table public\.notifications/i);
assert.match(sql, /revoke update on public\.profiles from public, anon, authenticated/i);
assert.match(sql, /grant update \(display_name, phone\) on public\.profiles to authenticated/i);
assert.doesNotMatch(sql, /insert into public\.packages/i, 'Do not seed unverified package prices');
assert.doesNotMatch(sql, /insert into public\.payment_accounts/i, 'Do not seed private receiving account details');
assert.doesNotMatch(sql, /4710ac8f8d601f21a261b60c6b7337628db175b4b1cdb8d48b4b5f621dcffb06/i, 'Do not seed a bootstrap token hash');
console.log('Fresh Supabase core schema is reproducible and contains no unverified prices, receiving details or bootstrap secrets.');
