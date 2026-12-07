import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const sql = await readFile('../supabase/migrations/20261206140000_profile_column_privileges.sql', 'utf8');
assert.match(sql, /revoke update on public\.profiles from public, anon, authenticated/i);
assert.match(sql, /grant update \(display_name, phone\) on public\.profiles to authenticated/i);
assert.doesNotMatch(sql, /grant update on public\.profiles to authenticated/i);
console.log('Customer profile self-service is restricted to non-privileged columns.');
