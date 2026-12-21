import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const migration = await readFile('../supabase/migrations/20261206120000_approved_game_scope_guard.sql', 'utf8');
const storefront = await readFile('../src/pages/games.tsx', 'utf8');

for (const brand of ['pubg mobile', 'free fire', 'efootball', 'fc mobile']) {
  assert.ok(migration.toLowerCase().includes("'" + brand + "'"), 'database guard must allow ' + brand);
}
assert.ok(migration.toLowerCase().includes("'ea fc mobile'"), 'existing EA FC Mobile alias must remain compatible');
assert.match(migration, /before insert or update of name, active on public\.games/i);
assert.match(migration, /before insert or update of category, brand, active on public\.catalog_products/i);
assert.match(migration, /new\.active is true[\s\S]*new\.category in \('game_topup', 'game_subscription'\)/i);
assert.match(migration, /outside Amir Shop approved game scope/i);
assert.match(storefront, /PUBG Mobile/i);
assert.match(storefront, /Free Fire/i);
assert.match(storefront, /eFootball/i);
assert.match(storefront, /FC Mobile/i);

console.log('Database activation guards restrict active game catalog entries to the four approved brands.');
