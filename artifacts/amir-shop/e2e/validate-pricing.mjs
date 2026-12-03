import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const source = await readFile('../src/pages/admin/packages.tsx', 'utf8');
const pricing = await readFile('../src/lib/pricing.ts', 'utf8');

// The storefront accepts official USD source prices and displays/charges MRU only.
assert.match(source, /import \\{ USD_TO_MRU_RATE, usdToMru \\} from '@\\/lib\\/pricing'/);
assert.match(source, /priceUsd:\\s*\\(pkg\\.price_usd\\s*&&\\s*pkg\\.price_usd\\s*>\\s*0\\)\\s*\\?\\s*pkg\\.price_usd/);
assert.match(source, /price_usd:\\s*formData\\.priceUsd/);
assert.match(source, /price:\\s*finalMruPrice/);
assert.match(source, /currency:\\s*'MRU'/);
assert.match(source, /أدخل السعر الرسمي بالدولار بشكل صحيح/);
assert.match(pricing, /export const USD_TO_MRU_RATE = 50/);
assert.match(pricing, /Math\\.ceil\\(\\(usd \\* USD_TO_MRU_RATE\\) - Number\\.EPSILON\\)/);
assert.doesNotMatch(source, /price:\\s*formData\\.price\\s*,?/);

console.log('USD source pricing and MRU-only checkout invariant checks passed.');
