import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';


const catalogProducts = [
  {
    id: 101,
    slug: 'premium-app-monthly',
    name: 'Premium App — شهر واحد',
    category: 'app_subscription',
    brand: 'Premium App',
    description: 'اشتراك شهري تجريبي للاختبار',
    image_url: null,
    source_url: 'https://example.com/pricing',
    source_price_usd: 4.99,
    price_mru: 250,
    region: 'Global',
    platform: 'Android',
    fulfillment_method: 'subscription',
    customer_input_type: 'email',
    customer_input_label: 'البريد الإلكتروني',
    source_verified_at: '2026-12-03T12:00:00.000Z',
    active: true,
    created_at: '2026-12-03T12:00:00.000Z',
    updated_at: '2026-12-03T12:00:00.000Z',
  },
];

const games = [
  { id: 1, name: 'PUBG Mobile', slug: 'pubg-mobile', active: true, image: null, created_at: '2026-01-01T00:00:00.000Z' },
  { id: 2, name: 'Free Fire', slug: 'free-fire', active: true, image: null, created_at: '2026-01-01T00:00:00.000Z' },
  { id: 3, name: 'eFootball', slug: 'efootball', active: true, image: null, created_at: '2026-01-01T00:00:00.000Z' },
  { id: 4, name: 'EA FC Mobile', slug: 'ea-fc-mobile', active: true, image: null, created_at: '2026-01-01T00:00:00.000Z' },
  { id: 5, name: 'Mobile Legends: Bang Bang', slug: 'mobile-legends', active: true, image: null, created_at: '2026-01-01T00:00:00.000Z' },
  { id: 6, name: 'Roblox', slug: 'roblox', active: true, image: null, created_at: '2026-01-01T00:00:00.000Z' },
  { id: 7, name: 'Clash of Clans', slug: 'clash-of-clans', active: true, image: null, created_at: '2026-01-01T00:00:00.000Z' },
  { id: 8, name: 'Brawl Stars', slug: 'brawl-stars', active: true, image: null, created_at: '2026-01-01T00:00:00.000Z' },
  { id: 9, name: 'Clash Royale', slug: 'clash-royale', active: true, image: null, created_at: '2026-01-01T00:00:00.000Z' },
];

test.beforeEach(async ({ page }) => {
  // Keep browser tests deterministic and never read or write the production database.
  await page.route('**/rest/v1/games*', async (route) => {
    const url = new URL(route.request().url());
    const idFilter = url.searchParams.get('id');
    const payload = idFilter === 'eq.1' ? games[0] : games;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(payload),
    });
  });
  await page.route('**/rest/v1/packages*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });
  await page.route('**/rest/v1/catalog_products*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(catalogProducts) });
  });
  await page.route('**/rest/v1/payment_methods*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ id: 1, name: 'Bankily', code: 'bankily' }]) });
  });
  await page.route('**/rest/v1/payment_accounts*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });
});

test('Arabic storefront loads and renders the mocked game catalog', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/أمير شوب/);
  await expect(page.getByRole('heading', { name: /عالمك الرقمي/ })).toBeVisible();
  await expect(page.getByText(/متجر أمير الرقمي الموريتاني/).first()).toBeVisible();
  await expect(page.getByText('PUBG Mobile', { exact: true })).toBeVisible();
  await expect(page.getByText('Free Fire', { exact: true })).toBeVisible();
  await expect(page.getByText('eFootball', { exact: true })).toBeVisible();
  await expect(page.getByText('EA FC Mobile', { exact: true })).toBeVisible();\n  await expect(page.locator('article').filter({ has: page.getByRole('heading', { name: 'EA FC Mobile', exact: true }) }).locator('img')).toHaveAttribute('src', /fc-mobile\.svg/);
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
});

test('newly added games use their own artwork instead of generic fallback', async ({ page }) => {
  await page.goto('/');

  const artwork = [
    ['Mobile Legends: Bang Bang', 'mobile-legends.svg'],
    ['Roblox', 'roblox.svg'],
    ['Clash of Clans', 'clash-of-clans.svg'],
    ['Brawl Stars', 'brawl-stars.svg'],
    ['Clash Royale', 'clash-royale.svg'],
  ] as const;

  for (const [name, image] of artwork) {
    const card = page.locator('article').filter({ has: page.getByRole('heading', { name, exact: true }) });
    await expect(card.locator('img')).toHaveAttribute('src', new RegExp(image));
  }
});

test('mobile navigation opens and reaches the customer account page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  await page.getByRole('button', { name: 'فتح القائمة' }).click();
  await expect(page.getByRole('link', { name: 'طلباتي' }).first()).toBeVisible();
  await page.locator('div.fixed.inset-0.z-50').getByRole('link', { name: 'حسابي', exact: true }).click();

  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByRole('heading', { name: /مرحبًا بعودتك|أنشئ حسابك/ })).toBeVisible();
});

test('language control switches the document direction and language', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /العربية/ }).click();

  await expect.poll(() => page.locator('html').getAttribute('lang')).toBe('en');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect(page.getByRole('navigation', { name: 'Browse categories' }).getByRole('link', { name: 'Home', exact: true })).toBeVisible();
});


test('game page stays non-purchasable when no verified MRU packages exist', async ({ page }) => {
  await page.goto('/games/1');

  await expect(page.getByRole('heading', { name: 'PUBG Mobile' })).toBeVisible();
  await expect(page.getByText(/لا توجد باقات مفعّلة بسعر معتمد بالأوقية الجديدة/)).toBeVisible();
  await expect(page.getByRole('link', { name: /اشتر الآن|Buy now/ })).toHaveCount(0);
});


test('storefront has no serious or critical automated accessibility violations', async ({ page }) => {
  await page.goto('/');
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();

  const seriousOrCritical = results.violations.filter(
    (violation) => violation.impact === 'serious' || violation.impact === 'critical',
  );
  expect(
    seriousOrCritical,
    seriousOrCritical.map((violation) => `${violation.id}: ${violation.help} (${violation.nodes.length} affected nodes)`).join('\n'),
  ).toEqual([]);
});


test('deep links to customer orders and admin login render the SPA', async ({ page }) => {
  await page.goto('/orders');
  await expect(page.getByRole('link', { name: 'دخول أو إنشاء حساب' })).toBeVisible();

  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'دخول إدارة أمير شوب' })).toBeVisible();
});


test('public digital catalog shows only verified offers with MRU prices', async ({ page }) => {
  await page.goto('/catalog');

  await expect(page.getByRole('heading', { name: /الكتالوج الرقمي/ })).toBeVisible();
  await expect(page.getByText('Premium App — شهر واحد')).toBeVisible();
  await expect(page.getByText('250 MRU')).toBeVisible();
  await expect(page.getByRole('link', { name: /تفاصيل المنتج|اطلب الآن/ })).toBeVisible();
});

test('home category cards open the matching catalog filter', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'اشتراكات الذكاء الاصطناعي — قريبًا', exact: true }).click();

  await expect(page).toHaveURL(url => new URL(url).pathname === '/catalog' && new URL(url).searchParams.get('category') === 'ai_subscription');
  await expect(page.getByRole('button', { name: 'اشتراكات الذكاء الاصطناعي' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('heading', { name: 'لا توجد منتجات متاحة حاليًا' })).toBeVisible();
});

test('catalog checkout stays blocked when no real payment receiving account is configured', async ({ page }) => {
  await page.goto('/catalog/101/order');

  await expect(page.getByRole('heading', { name: 'Premium App — شهر واحد' })).toBeVisible();
  await expect(page.getByRole('status')).toContainText(/لا توجد وسيلة دفع مجهزة/);
  await expect(page.getByRole('button', { name: /تأكيد الطلب/ })).toHaveCount(0);
});

test('catalog exposes separate streaming and creative subscription filters', async ({ page }) => {
  await page.goto('/catalog');

  await expect(page.getByRole('button', { name: 'اشتراكات البث والترفيه' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'اشتراكات التصميم والإبداع' })).toBeVisible();

  await page.getByRole('button', { name: 'اشتراكات البث والترفيه' }).click();
  await expect(page.getByRole('button', { name: 'اشتراكات البث والترفيه' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('heading', { name: 'لا توجد منتجات متاحة حاليًا' })).toBeVisible();
});
