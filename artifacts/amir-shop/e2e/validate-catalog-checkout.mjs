import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const read = (path) => readFile(path, 'utf8');
const [app, catalog, checkout, gameCheckout, proofSubmit, migration, proofMigration] = await Promise.all([
  read('../src/App.tsx'),
  read('../src/pages/catalog.tsx'),
  read('../src/pages/catalog-order-form.tsx'),
  read('../src/pages/order-form.tsx'),
  read('../src/lib/submit-payment-proof.ts'),
  read('../supabase/migrations/20261203210000_catalog_orders_compatibility.sql'),
  read('../supabase/migrations/20261203230000_secure_payment_proof_submission.sql'),
]);

assert.match(app, /<Route path="\/catalog" component={CatalogPage} \/>/);
assert.match(app, /<Route path="\/catalog\/:id\/order" component={CatalogOrderForm} \/>/);
assert.match(catalog, /\.eq\('active', true\)/);
assert.match(catalog, /\.not\('source_verified_at', 'is', null\)/);
assert.match(catalog, /Number\(product\.price_mru\).*MRU/);
assert.match(checkout, /paymentMethods\.length === 0/);
assert.match(checkout, /لا توجد وسيلة دفع مجهزة بحساب استقبال فعلي/);
assert.match(checkout, /catalog_product_id: product\.id/);
assert.match(checkout, /\.select\('id,total_amount,currency'\)/);
assert.match(checkout, /amount,/);
assert.match(checkout, /proofUploaded && orderId/);
assert.doesNotMatch(checkout, /amount:\s*0/);
assert.doesNotMatch(checkout, /total_amount:\s*product\.price_mru/);
assert.match(migration, /security definer/i);
assert.match(migration, /new\.total_amount := v_price \* new\.quantity/);
assert.match(migration, /cp\.active is true/);
assert.match(migration, /cp\.source_verified_at is not null/);
assert.match(gameCheckout, /\.select\('id,total_amount'\)/);
// Proof amount must be the server-derived order total: the game checkout
// passes it as orderTotal and the shared helper writes it as the amount.
assert.match(gameCheckout, /orderTotal: activeOrderTotal/);
assert.match(proofSubmit, /amount: args\.orderTotal/);
assert.doesNotMatch(gameCheckout, /amount:\s*0/);
assert.doesNotMatch(proofSubmit, /amount:\s*0/);

assert.match(proofMigration, /new\.status is distinct from 'pending'/);
assert.match(proofMigration, /new\.amount is distinct from v_order_total/);
assert.match(proofMigration, /Selected payment method has no active receiving account/);
assert.match(proofMigration, /from storage\.objects so[\s\S]*so\.bucket_id = 'payment-proofs'[\s\S]*so\.name = new\.proof_url[\s\S]*so\.owner_id = auth\.uid\(\)::text or so\.owner = auth\.uid\(\)/i);
assert.match(proofMigration, /Payment proof file must exist in the private bucket and belong to the authenticated user/);
assert.match(proofMigration, /private\.is_admin\(\)/);
assert.match(proofMigration, /file_size_limit = 10485760/);
assert.match(proofMigration, /allowed_mime_types = array\['image\/jpeg', 'image\/png', 'image\/webp'\]/);

console.log('Catalog visibility, guarded checkout, server-derived totals, and proof amounts validated.');
