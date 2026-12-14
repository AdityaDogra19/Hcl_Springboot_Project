import { test, expect } from '@playwright/test';

test.describe('FlashBite E2E Browser Suite', () => {
  test('1. Homepage branding & restaurant listing', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto('/');
    await expect(page).toHaveTitle(/FlashBite/);
    await expect(page.locator('.fd-brand')).toContainText('FlashBite');
    await expect(page.locator('.fd-card, .card').first()).toBeVisible({ timeout: 10000 });
    expect(errors).toEqual([]);
  });

  test('2. Unauthenticated user redirected from protected route', async ({ page }) => {
    await page.goto('/orders');
    await expect(page).toHaveURL(/\/login/);
  });

  test('3. Customer registration, restaurant browse, cart, checkout & order tracking', async ({ page }) => {
    const uniqueEmail = `pw_${Date.now()}@flashbite.com`;
    await page.goto('/register');
    const inputs = page.locator('form input');
    await inputs.nth(0).fill('Playwright Customer');
    await inputs.nth(1).fill(uniqueEmail);
    await inputs.nth(2).fill('9876543210');
    await inputs.nth(3).fill('Password123!');
    await page.locator('form button').click();

    await expect(page).toHaveURL(/\/$/);
    await page.locator('.fd-card, .card').first().click();
    await expect(page).toHaveURL(/\/restaurant\/\d+/);

    await page.getByRole('button', { name: /add/i }).first().click();
    await page.goto('/cart');
    await expect(page.getByText(/subtotal|total/i).first()).toBeVisible();

    const addrInput = page.getByPlaceholder(/address/i).first();
    if (await addrInput.isVisible()) {
      await addrInput.fill('99 Playwright Lane, Bangalore');
    }
    await page.getByRole('button', { name: /place order/i }).click();
    await expect(page).toHaveURL(/\/orders\/\d+/);
    await expect(page.getByText(/Order Timeline/i)).toBeVisible();
    await expect(page.getByText(/Delivery OTP/i)).toBeVisible();

    await page.goto('/orders');
    await expect(page.getByText(/Spice Garden|Order #/i).first()).toBeVisible();
  });

  test('4. Restaurant Owner, Delivery Partner & Admin dashboards', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Restaurant' }).click();
    await expect(page).toHaveURL(/\/owner/);

    await page.getByRole('button', { name: /logout/i }).click();
    await page.goto('/login');
    await page.getByRole('button', { name: 'Delivery' }).click();
    await expect(page).toHaveURL(/\/delivery/);
    await expect(page.getByText(/FlashBite Rider Dashboard/i)).toBeVisible();

    await page.getByRole('button', { name: /logout/i }).click();
    await page.goto('/login');
    await page.getByRole('button', { name: 'Admin' }).click();
    await expect(page).toHaveURL(/\/admin/);
  });
});
