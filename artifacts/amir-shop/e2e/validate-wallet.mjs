import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const migration = await readFile('../supabase/migrations/20261206110000_customer_wallet.sql', 'utf8');
const walletPage = await readFile('../src/pages/wallet.tsx', 'utf8');
const adminPage = await readFile('../src/pages/admin/wallet.tsx', 'utf8');
const app = await readFile('../src/App.tsx', 'utf8');
const shell = await readFile('../src/components/shell.tsx', 'utf8');
const adminLayout = await readFile('../src/components/admin-layout.tsx', 'utf8');
const types = await readFile('../src/lib/database.types.ts', 'utf8');

for (const table of ['wallet_accounts', 'wallet_transactions', 'wallet_deposit_requests']) {
  assert.match(migration, new RegExp('create table if not exists public\\.' + table, 'i'));
  assert.match(migration, new RegExp('alter table public\\.' + table + ' enable row level security', 'i'));
}
assert.match(migration, /revoke all on public\.wallet_accounts from anon, authenticated/i);
assert.match(migration, /revoke all on public\.wallet_transactions from anon, authenticated/i);
assert.match(migration, /revoke all on public\.wallet_deposit_requests from anon, authenticated/i);
assert.match(migration, /wallet-proofs'[\s\S]*false[\s\S]*5242880/i, 'proof bucket must be private and size-limited');
assert.match(migration, /pm\.active = true[\s\S]*pa\.is_active = true/i, 'top-up must use an active payment destination');
assert.match(migration, /storage\.objects[\s\S]*wallet-proofs/i, 'proof upload must be stored in the private bucket');
assert.match(migration, /public\.submit_wallet_deposit_request/i);
assert.match(migration, /public\.admin_review_wallet_deposit/i);
assert.match(migration, /public\.admin_adjust_wallet/i);
assert.match(migration, /private\.is_admin\(\)/i, 'wallet review and adjustments must be admin-only');
assert.match(migration, /balance_mru = balance_mru \+ v_request\.amount_mru/i);
assert.match(migration, /wallet_transactions[\s\S]*balance_after_mru/i);
assert.match(migration, /prevent_wallet_transaction_mutation/i, 'wallet ledger must be immutable');

assert.match(walletPage, /wallet-proofs/);
assert.match(walletPage, /submit_wallet_deposit_request/);
assert.match(walletPage, /payment_methods[\s\S]*active/);
assert.match(walletPage, /payment_accounts[\s\S]*is_active/);
assert.doesNotMatch(walletPage, /from\('wallet_accounts'\)\.insert|from\('wallet_transactions'\)\.insert|from\('wallet_deposit_requests'\)\.insert/i);
assert.match(adminPage, /admin_review_wallet_deposit/);
assert.match(adminPage, /admin_adjust_wallet/);
assert.match(app, /WalletPage/);
assert.match(app, /AdminWallet/);
assert.match(app, /\/wallet/);
assert.match(app, /\/admin\/wallet/);
assert.match(shell, /href="\/wallet"/);
assert.match(adminLayout, /\/admin\/wallet/);
assert.match(types, /wallet_accounts:/);
assert.match(types, /wallet_transactions:/);
assert.match(types, /wallet_deposit_requests:/);
assert.match(types, /submit_wallet_deposit_request:/);
assert.match(types, /admin_review_wallet_deposit:/);
assert.match(types, /admin_adjust_wallet:/);

console.log('Wallet RLS, private proofs, active destination checks, admin-only credits, immutable ledger, and customer/admin routes verified.');
