import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const games = [
  { id: 1, name: 'PUBG Mobile', slug: 'pubg-mobile', active: true, image: null, created_at: '2026-01-01T00:00:00.000Z' },
  { id: 2, name: 'Free Fire', slug: 'free-fire', active: true, image: null, created_at: '2026-01-01T00:00:00.000Z' },
  { id: 3, name: 'eFootball', slug: 'efootball', active: true, image: null, created_at: '2026-01-01T00:00:00.000Z' },
  { id: 4, name: 'FC Mobile', slug: 'fc-mobile', active: true, image: null, created_at: '2026-01-01T00:00:00.000Z' },
];

test.beforeEach(async ({ page }) => {
  // Mock auth as unauthenticated and keep browser tests deterministic; never access production/local Supabase.
  await page.route('**/auth/v1/user*', async (route) => {
    await route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ message: 'Not authenticated', error: 'invalid_token' }) });
  });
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
});

test('Arabic storefront loads and renders the mocked game catalog', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/أمير شوب/);
  await expect(page.getByRole('heading', { name: /اشحن عالمك/ })).toBeVisible();
  await expect(page.getByText(/متجر أمير الرقمي الموريتاني/).first()).toBeVisible();
  await expect(page.getByText('PUBG Mobile', { exact: true })).toBeVisible();
  await expect(page.getByText('Free Fire', { exact: true })).toBeVisible();
  await expect(page.getByText('eFootball', { exact: true })).toBeVisible();
  await expect(page.getByText('FC Mobile', { exact: true })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
});

test('mobile navigation opens and reaches the customer account page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  await page.getByRole('button', { name: 'فتح القائمة' }).click();
  await expect(page.getByRole('link', { name: 'طلباتي' }).first()).toBeVisible();
  await page.getByRole('link', { name: 'حسابي' }).first().click();

  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByRole('heading', { name: 'حسابك في أمير شوب' })).toBeVisible();
});

test('language control switches the document direction and language', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /العربية/ }).click();

  await expect.poll(() => page.locator('html').getAttribute('lang')).toBe('en');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect(page.getByRole('link', { name: 'Home' })).toBeVisible();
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
  await expect(page.getByRole('heading', { name: 'ADMIN LOGIN' })).toBeVisible();
});
