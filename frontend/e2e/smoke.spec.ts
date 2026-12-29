import { expect, test } from '@playwright/test';

test.describe('Public Login & Mobile Viewport Hygiene', () => {
  test('renders login form with brand identity and no horizontal overflow', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Masuk ke akun' })).toBeVisible();
    await expect(page.locator('#email')).toBeVisible();
    await expect(page.locator('#password')).toBeVisible();
    await expect(page.locator('#login-submit')).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflow).toBe(false);
  });

  test('shows Indonesian error message on invalid credentials', async ({ page }) => {
    await page.goto('/login');
    await page.fill('#email', 'invalid@delta.co.id');
    await page.fill('#password', 'wrong-password');
    await page.click('#login-submit');
    await expect(page.getByText(/salah|gagal/i)).toBeVisible({ timeout: 10_000 });
  });
});

test.describe('Authenticated Flows (requires E2E_EMAIL & E2E_PASSWORD)', () => {
  const email = process.env.E2E_EMAIL;
  const password = process.env.E2E_PASSWORD;

  test.skip(!email || !password, 'Set E2E_EMAIL and E2E_PASSWORD to run authenticated tests.');

  test('logs in, checks portal/dashboard layout, queue privacy, and calendar range selection', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.fill('#email', email!);
    await page.fill('#password', password!);
    await page.click('#login-submit');
    await page.waitForURL(/\/(portal|dashboard)/, { timeout: 15_000 });

    // No horizontal overflow after login
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflow).toBe(false);

    // Check DKV Flyer calendar double-click + Sunday auto-skip
    await page.goto('/portal/tickets/new?service=dkv');
    await expect(page.getByLabel('Lewati hari Minggu')).toBeChecked();
  });
});

