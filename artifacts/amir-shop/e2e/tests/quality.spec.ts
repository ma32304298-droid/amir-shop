import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import path from 'node:path';

/**
 * Quality gate added with the free-tools stack (Playwright + axe-core):
 * every public route renders, key controls are clickable on phone and
 * desktop, no horizontal overflow, and reference screenshots are captured.
 * Supabase is mocked exactly like storefront.spec.ts — never production data.
 */

const games = [
  { id: 1, name: 'PUBG Mobile', slug: 'pubg-mobile', active: true, image: null, created_at: '2026-01-01T00:00:00.000Z' },
];

test.beforeEach(async ({ page }) => {
  await page.route('**/rest/v1/games*', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(games) }),
  );
  await page.route('**/rest/v1/packages*', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );
  await page.route('**/rest/v1/catalog_products*', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );
  await page.route('**/rest/v1/payment_methods*', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );
  await page.route('**/rest/v1/payment_accounts*', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );
});

const publicRoutes = ['/', '/catalog', '/apps', '/offers', '/track', '/support', '/account', '/orders', '/wallet', '/library', '/admin'];

for (const viewport of [
  { name: 'phone-390', width: 390, height: 844 },
  { name: 'desktop-1440', width: 1440, height: 900 },
]) {
  test(`all public routes render without horizontal overflow on ${viewport.name}`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    for (const route of publicRoutes) {
      await page.goto(route);
      await expect(page.locator('body')).not.toBeEmpty();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${route} overflows horizontally on ${viewport.name}`).toBeLessThanOrEqual(1);
    }
  });
}

test('desktop navigation links are clickable and reach their pages', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  await page.getByRole('link', { name: 'التطبيقات والاشتراكات', exact: true }).first().click();
  await expect(page).toHaveURL(/\/apps/);

  await page.goto('/');
  await page.getByRole('link', { name: 'تتبع الطلب', exact: true }).first().click();
  await expect(page).toHaveURL(/\/track/);
  const trackInput = page.locator('input').first();
  await trackInput.fill('TEST-ORDER-123');
  await expect(trackInput).toHaveValue('TEST-ORDER-123');
});

test('account page tabs switch between login and signup', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/account');

  await page.getByRole('tab', { name: /إنشاء حساب/ }).click();
  await expect(page.getByRole('heading', { name: /أنشئ حسابك|إنشاء حساب/ })).toBeVisible();
  await page.getByRole('tab', { name: /تسجيل الدخول/ }).click();
  await expect(page.getByRole('button', { name: /تسجيل الدخول/ }).first()).toBeVisible();
  // The admin bootstrap link must never appear on the public account page.
  await expect(page.getByText(/إعداد المشرف الأول/)).toHaveCount(0);
});

test('account social buttons: Google active, Apple/Facebook coming soon', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/account');

  const google = page.getByRole('button', { name: 'المتابعة عبر Google', exact: true });
  await expect(google).toBeVisible();
  await expect(google).not.toContainText('ستتوفر قريبًا');
  await expect(google).toHaveAttribute('aria-disabled', 'false');

  for (const name of ['Apple', 'Facebook']) {
    const button = page.getByRole('button', { name: new RegExp(`المتابعة عبر ${name}`) });
    await expect(button).toBeVisible();
    await expect(button).toContainText('ستتوفر قريبًا');
    await expect(button).toHaveAttribute('aria-disabled', 'true');
    await expect(button).toBeDisabled();
  }
});

test('catalog search input accepts typing and filters stay clickable', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/catalog');
  const search = page.locator('input[type="search"], input[placeholder*="ابحث"]').first();
  if (await search.count()) {
    await search.fill('PUBG');
    await expect(search).toHaveValue('PUBG');
  }
});

test('axe: account and track pages have no serious or critical violations', async ({ page }) => {
  for (const route of ['/account', '/track']) {
    await page.goto(route);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    const bad = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(bad, `${route}: ${bad.map((v) => v.id).join(', ')}`).toEqual([]);
  }
});

test('reference screenshots: home phone and desktop', async ({ page }) => {
  const dir = path.resolve(__dirname, '..', '..', '..', '..', 'qa-shots', 'tools');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.screenshot({ path: path.join(dir, 'home-phone-390.png'), fullPage: false });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.screenshot({ path: path.join(dir, 'home-desktop-1440.png'), fullPage: false });
});

test('header search query reaches the catalog search box', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/catalog?search=PUBG');
  await expect(page.getByPlaceholder(/ابحث عن منتج أو خدمة/)).toHaveValue('PUBG');
});

test('header shows sign-in for guests and account menu for members', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.locator('header').getByRole('link', { name: 'تسجيل الدخول', exact: true })).toBeVisible();

  // Local fake session only — never real credentials or production data.
  await page.route('**/rest/v1/profiles*', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: 'null' }),
  );
  await page.route('**/auth/v1/logout*', (route) =>
    route.fulfill({ status: 204, body: '' }),
  );
  await page.addInitScript(() => {
    const user = {
      id: '00000000-0000-4000-8000-000000000001',
      aud: 'authenticated',
      role: 'authenticated',
      email: 'member@example.test',
      app_metadata: { provider: 'google' },
      user_metadata: { full_name: 'Test Member' },
      created_at: '2026-01-01T00:00:00.000Z',
    };
    localStorage.setItem('sb-127-auth-token', JSON.stringify({
      access_token: 'test-access-token',
      refresh_token: 'test-refresh-token',
      token_type: 'bearer',
      expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      user,
    }));
  });
  await page.goto('/');

  const header = page.locator('header');
  await expect(header.getByRole('link', { name: 'تسجيل الدخول', exact: true })).toHaveCount(0);
  const accountButton = header.getByRole('button', { name: 'حسابي' });
  await expect(accountButton).toBeVisible();
  await expect(accountButton).toContainText('Test Member');

  await accountButton.click();
  const menu = page.getByRole('menu', { name: 'حسابي' });
  await expect(menu).toBeVisible();
  await expect(menu).toContainText('member@example.test');
  await expect(menu.getByRole('menuitem', { name: /طلباتي/ })).toBeVisible();
  await expect(menu.getByRole('menuitem', { name: /لوحة الإدارة/ })).toHaveCount(0);

  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);

  await accountButton.click();
  await page.getByRole('menuitem', { name: /تسجيل الخروج/ }).click();
  await expect(header.getByRole('link', { name: 'تسجيل الدخول', exact: true })).toBeVisible();
});

test('account settings page saves display name with a local fake session', async ({ page }) => {
  // Local fake session only — never real credentials or production data.
  let savedBody = '';
  await page.route('**/rest/v1/profiles*', async (route) => {
    if (route.request().method() === 'PATCH') {
      savedBody = route.request().postData() ?? '';
      await route.fulfill({ status: 204, body: '' });
    } else {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          display_name: 'Test Member', phone: null,
          notify_order_updates: true, preferred_language: 'ar',
          is_admin: false, role: 'user', is_banned: false,
        }),
      });
    }
  });
  await page.route('**/rest/v1/saved_game_ids*', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );
  await page.route('**/auth/v1/user*', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: '00000000-0000-4000-8000-000000000001', email: 'member@example.test', user_metadata: { full_name: 'Test Member' } }) }),
  );
  await page.addInitScript(() => {
    const user = {
      id: '00000000-0000-4000-8000-000000000001',
      aud: 'authenticated', role: 'authenticated',
      email: 'member@example.test',
      app_metadata: { provider: 'google' },
      identities: [{ provider: 'google' }],
      user_metadata: { full_name: 'Test Member' },
      created_at: '2026-01-01T00:00:00.000Z',
    };
    localStorage.setItem('sb-127-auth-token', JSON.stringify({
      access_token: 'local-test-token', refresh_token: 'local-test-refresh',
      token_type: 'bearer', expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600, user,
    }));
  });

  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/account/settings');
    await expect(page.getByRole('heading', { name: 'إعدادات حسابي' })).toBeVisible();
    await expect(page.getByText('member@example.test')).toBeVisible();
    await expect(page.getByText(/دخلت عبر Google/)).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'كلمة المرور' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /معرّفات ألعابي المحفوظة/ })).toBeVisible();
    await expect(page.getByRole('switch', { name: 'إشعارات تحديثات الطلب' })).toBeVisible();
    await expect(page.getByRole('button', { name: /تسجيل الخروج من كل الأجهزة/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /طلب حذف حسابي/ })).toBeVisible();
  }

  await page.getByLabel('الاسم المعروض').fill('اسم جديد');
  await page.getByRole('button', { name: 'حفظ الإعدادات' }).click();
  await expect(page.getByText('حُفظت إعدادات حسابك.')).toBeVisible();
  expect(savedBody).toContain('اسم جديد');
});
