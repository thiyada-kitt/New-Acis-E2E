import { test, expect } from '@playwright/test';
import { hasStaffCredentials, loginAsStaff } from './utils/auth';

test('unauthenticated users are redirected to login', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole('heading', { name: 'เข้าสู่ระบบ' })).toBeVisible();
});

test('staff login routes to role home', async ({ page }) => {
  test.skip(!hasStaffCredentials, 'Missing E2E_STAFF_USERNAME or E2E_STAFF_PASSWORD');

  await loginAsStaff(page);
  await expect(page).toHaveURL(/\/(dashboard|manage-meal|admin\/users)/);
});
