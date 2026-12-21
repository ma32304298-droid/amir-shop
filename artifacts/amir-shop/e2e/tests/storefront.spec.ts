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

test('home is a short front door: hero and section cards only', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/أمير شوب/);
  await expect(page.getByRole('heading', { name: /وجهتك الأولى لشحن/ })).toBeVisible();
  await expect(page.getByText(/متجرك الموثوق في موريتانيا/).first()).toBeVisible();
  // Sections open only when pressed; games/apps/packages are not listed on home.
  for (const name of [/فتح قسم الألعاب/, /فتح قسم التطبيقات/, /فتح قسم العروض/, /تتبع طلبك/, /فتح قسم الدعم/]) {
    await expect(page.getByRole('link', { name }).first()).toBeVisible();
  }
  await expect(page.getByText('PUBG Mobile', { exact: true })).toHaveCount(0);
  await expect(page.getByText(/MRU/).filter({ hasText: /\d/ })).toHaveCount(0);
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');

  await page.getByRole('link', { name: /فتح قسم الألعاب/ }).first().click();
  await expect(page).toHaveURL(/\/games$/);
  await expect(page.getByRole('heading', { name: /شحن الألعاب/ })).toBeVisible();
});

test('newly added games render cards with official Google Play artwork', async ({ page }) => {
  await page.goto('/games');

  const artwork = [
    ['Mobile Legends: Bang Bang', 'official/mobile-legends.webp'],
    ['Roblox', 'official/roblox.webp'],
    ['Clash of Clans', 'official/clash-of-clans.webp'],
    ['Brawl Stars', 'official/brawl-stars.webp'],
    ['Clash Royale', 'official/clash-royale.webp'],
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
  await expect(page.getByRole('heading', { name: /تسجيل الدخول|إنشاء حساب جديد/ })).toBeVisible();
});

test('language control switches the document direction and language', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /العربية/ }).click();

  await expect.poll(() => page.locator('html').getAttribute('lang')).toBe('en');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect(page.getByRole('navigation', { name: 'Home' }).getByRole('link', { name: 'Home', exact: true }).first()).toBeVisible();
});


test('guest sees the game and official artwork but no packages or prices', async ({ page }) => {
  await page.goto('/games/1');

  await expect(page.getByRole('heading', { name: 'PUBG Mobile' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /باقات هذه اللعبة وأسعارها للمسجلين/ })).toBeVisible();
  await expect(page.getByRole('note').getByRole('link', { name: 'تسجيل الدخول', exact: true })).toBeVisible();
  await expect(page.getByText(/\d+ MRU/)).toHaveCount(0);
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


test('guest catalog shows brands and login gate, never packages or prices', async ({ page }) => {
  await page.goto('/catalog');

  await expect(page.getByRole('heading', { name: /الكتالوج الرقمي/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: /الباقات والأسعار للمسجلين/ })).toBeVisible();
  await expect(page.getByText('Premium App — شهر واحد')).toHaveCount(0);
  await expect(page.getByText('250 MRU')).toHaveCount(0);
  await expect(page.getByRole('link', { name: /اطلب الآن/ })).toHaveCount(0);
});

test('signed-in member sees catalog packages with MRU prices', async ({ page }) => {
  await page.addInitScript(() => {
    const session = {
      access_token: 'test-access-token', token_type: 'bearer', expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'test-refresh',
      user: { id: '11111111-1111-1111-1111-111111111111', email: 'member@example.com', aud: 'authenticated', role: 'authenticated' },
    };
    for (const key of Object.keys(localStorage)) if (key.startsWith('sb-')) localStorage.removeItem(key);
    for (const k of ['sb-placeholder-auth-token','sb-127-auth-token','sb-localhost-auth-token']) localStorage.setItem(k, JSON.stringify(session));
  });
  await page.route('**/auth/v1/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: '11111111-1111-1111-1111-111111111111', email: 'member@example.com', aud: 'authenticated', role: 'authenticated' }) });
  });
  await page.goto('/catalog');

  await expect(page.getByText('Premium App — شهر واحد')).toBeVisible();
  await expect(page.getByText('250 MRU')).toBeVisible();
  await expect(page.getByRole('link', { name: /اطلب الآن/ })).toBeVisible();
});

test('home apps section card opens the apps page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /فتح قسم التطبيقات/ }).first().click();
  await expect(page).toHaveURL(/\/apps/);
  await expect(page.getByRole('heading', { name: /التطبيقات والاشتراكات/ })).toBeVisible();
});

test('guest checkout shows the login gate and no price', async ({ page }) => {
  await page.goto('/catalog/101/order');

  await expect(page.getByRole('heading', { name: /إتمام الطلب للمسجلين/ })).toBeVisible();
  await expect(page.getByText('250 MRU')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /تأكيد الطلب/ })).toHaveCount(0);
});

test('catalog exposes separate streaming and creative subscription filters', async ({ page }) => {
  await page.goto('/catalog');

  await expect(page.getByRole('button', { name: 'اشتراكات البث والترفيه' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'اشتراكات التصميم والإبداع' })).toBeVisible();

  await page.getByRole('button', { name: 'اشتراكات البث والترفيه' }).click();
  await expect(page.getByRole('button', { name: 'اشتراكات البث والترفيه' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('heading', { name: /الباقات والأسعار للمسجلين/ })).toBeVisible();
});

test('store assistant answers top-up questions and hands off honestly', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /فتح مساعد المتجر/ }).click();
  await expect(page.getByRole('region', { name: /مساعد Amir Shop/ })).toBeVisible();
  await page.getByRole('button', { name: 'كيف أشحن لعبة؟' }).click();
  await expect(page.getByText(/قسم شحن الألعاب/)).toBeVisible();
  await expect(page.getByRole('button', { name: '🎮 شحن لعبة' })).toBeVisible();
  await page.getByLabel(/سؤالك للمساعد/).fill('كم سعر اشتراك شاهد؟');
  await page.getByRole('button', { name: /إرسال السؤال/ }).click();
  await expect(page.getByText(/MBC Shahid/).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'إجابة مفيدة' }).last()).toBeVisible();
  await page.getByLabel(/سؤالك للمساعد/).fill('كيف الطقس اليوم؟');
  await page.getByRole('button', { name: /إرسال السؤال/ }).click();
  await expect(page.getByText(/ما عندي بيانات طقس مباشرة/)).toBeVisible();
  await page.getByLabel(/سؤالك للمساعد/).fill('ما هي عاصمة اليابان؟');
  await page.getByRole('button', { name: /إرسال السؤال/ }).click();
  await expect(page.getByText(/ما أخترع/)).toBeVisible();
});

test('points wallet is shown as coming soon for members', async ({ page }) => {
  await page.addInitScript(() => {
    const session = {
      access_token: 'test-token', token_type: 'bearer',
      expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'test-refresh',
      user: { id: '11111111-1111-1111-1111-111111111111', email: 'member@example.com', aud: 'authenticated', role: 'authenticated' },
    };
    for (const key of Object.keys(localStorage)) if (key.startsWith('sb-')) localStorage.removeItem(key);
    for (const k of ['sb-placeholder-auth-token','sb-127-auth-token','sb-localhost-auth-token']) localStorage.setItem(k, JSON.stringify(session));
  });
  await page.route('**/auth/v1/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: '11111111-1111-1111-1111-111111111111', email: 'member@example.com', aud: 'authenticated', role: 'authenticated' }) });
  });
  await page.route('**/rest/v1/wallet_*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });
  await page.goto('/wallet');
  await expect(page.getByRole('heading', { name: 'محفظة النقاط' })).toBeVisible();
  await expect(page.getByText('ستتوفر قريباً', { exact: true })).toBeVisible();
  await expect(page.getByText(/ادفع بها شحن الألعاب/)).toBeVisible();
});

test('luxury showcase carousel renders and advances', async ({ page }) => {
  await page.goto('/');
  const carousel = page.getByTestId('showcase-carousel');
  await expect(carousel).toBeVisible();
  await expect(carousel.getByText('شحن الألعاب').first()).toBeVisible();
  await carousel.getByRole('button', { name: 'الشريحة التالية' }).click();
  await expect(carousel.getByText('ألعاب أكثر').first()).toBeVisible();
});
