import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const sql=await readFile('../supabase/migrations/20261204150000_consolidate_permissive_rls_policies.sql','utf8');
for(const table of ['games','orders','packages','payment_accounts','payment_methods','payment_proofs','profiles']) {
 assert.ok(sql.includes('on public.'+table),'Missing RLS policy consolidation for '+table);
}
for(const statement of [
 'Anon reads active games','Authenticated reads active games or admin',
 'Owners or admins read orders','Owners create pending or admins insert orders',
 'Authenticated reads active packages or admin','Authenticated reads active payment accounts or admin',
 'Authenticated reads active payment methods or admin','Owners or admins read payment proofs',
 'Owners add own proofs or admins','Owners or admins read profiles','Owners update own profile or admins',
 'Admins update orders','Admins update payment proofs','Admins insert profiles'
]) assert.ok(sql.includes(statement),'Missing policy: '+statement);
assert.match(sql,/status = 'pending'/);
assert.match(sql,/user_id = \(select auth\.uid\(\)\)/);
assert.match(sql,/select private\.is_admin\(\)/);
assert.doesNotMatch(sql,/grant all|grant insert, update, delete/i);
console.log('RLS consolidation preserves active storefront reads, owner-scoped data, and admin-only management.');
