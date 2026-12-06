import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const shell = await readFile('../src/components/shell.tsx', 'utf8');
const home = await readFile('../src/pages/home.tsx', 'utf8');
const css = await readFile('../src/index.css', 'utf8');

assert.match(shell, /marketplace-sidebar/, 'desktop category sidebar must exist');
assert.match(shell, /شحن الألعاب/, 'Arabic game category must be present');
assert.match(shell, /aria-label=/, 'navigation controls must have accessible labels');
assert.match(shell, /changeLanguage/, 'Arabic, English, and French language switching must remain available');
assert.match(shell, /NotificationsCenter/, 'customer notification center must remain available');

assert.match(home, /السوق الرقمي الفاخر/, 'premium Arabic marketplace hero must be present');
assert.match(home, /اشتراكات الذكاء الاصطناعي/, 'AI subscriptions category must be represented');
assert.match(home, /بطاقات الهدايا والأكواد/, 'gift cards category must be represented');
assert.match(home, /supabase\.from\('games'\)/, 'game catalog must remain database-backed');
assert.match(home, /currency.*MRU|MRU.*currency/s, 'the storefront must continue to present MRU pricing context');
assert.match(home, /قريبًا|قيد التجهيز|غير متاح/, 'unverified catalog categories must not be presented as live inventory');

assert.match(css, /--primary:\s*43\s+\d+%\s+\d+%/, 'primary design token must use the antique-gold palette');
assert.match(css, /marketplace-gold/, 'premium marketplace utility styles must exist');

console.log('Premium marketplace structure, Arabic RTL labels, MRU context, database-backed catalog, and accessibility hooks verified.');
