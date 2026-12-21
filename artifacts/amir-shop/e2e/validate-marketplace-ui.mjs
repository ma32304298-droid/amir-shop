import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const shell = await readFile('../src/components/shell.tsx', 'utf8');
const home = await readFile('../src/pages/home.tsx', 'utf8');
const games = await readFile('../src/pages/games.tsx', 'utf8');
const catalog = await readFile('../src/pages/catalog.tsx', 'utf8');
const css = await readFile('../src/index.css', 'utf8');

assert.match(shell, /navItems/, 'approved top navigation must exist');
assert.match(shell, /href: '\/apps'/, 'apps category nav must exist');
assert.match(shell, /href="\/wallet"/, 'wallet must be reachable from the shell');
assert.match(shell, /href="\/library"/, 'digital library must be reachable from the shell');
assert.match(home, /شحن الألعاب/, 'Arabic game category must be present');
assert.match(shell, /aria-label=/, 'navigation controls must have accessible labels');
assert.match(shell, /changeLanguage/, 'Arabic, English, and French language switching must remain available');
assert.match(shell, /NotificationsCenter/, 'customer notification center must remain available');

assert.match(home, /اختر قسمك من الأسفل/, 'premium Arabic marketplace hero must be present');
assert.match(home, /اشتراكات الذكاء الاصطناعي/, 'AI subscriptions category must be represented');
assert.match(home, /نتفليكس/, 'streaming subscriptions category must be represented');
assert.match(games, /supabase\.from\('games'\)/, 'game catalog must remain database-backed');
assert.match(home, /أقسام المتجر/, 'home must be section cards only');
assert.doesNotMatch(home, /supabase\.from\('packages'\)/, 'home must not list packages');
assert.match(catalog, /LoginGate/, 'catalog packages/prices must be member-gated');
assert.match(home, /MRU|الأوقية الجديدة/, 'the storefront must continue to present MRU pricing context');
assert.match(home, /ستتوفر قريباً|قريبًا|قيد التجهيز|غير متاح/, 'unverified catalog categories must not be presented as live inventory');

assert.match(css, /--primary:\s*43\s+\d+%\s+\d+%/, 'primary design token must use the antique-gold palette');
assert.match(css, /marketplace-gold/, 'premium marketplace utility styles must exist');

console.log('Premium marketplace structure, Arabic RTL labels, MRU context, database-backed catalog, and accessibility hooks verified.');
