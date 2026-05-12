import { test, expect } from '@playwright/test';
import { hasStaffCredentials, loginAsStaff, STAFF_ROLE } from './utils/auth';

const isKitchenRole = STAFF_ROLE === 'kitchen';
const isAdminRole = STAFF_ROLE === 'admin';

test('warehouse page renders and shows tabs', async ({ page }) => {
  test.skip(!hasStaffCredentials, 'Missing E2E_STAFF_USERNAME or E2E_STAFF_PASSWORD');
  test.skip(isKitchenRole || isAdminRole, 'Role does not have warehouse access');

  await loginAsStaff(page);
  await page.goto('/warehouse');

  await expect(page.getByRole('heading', { name: 'ยาและเวชภัณฑ์' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'รายการเวชภัณฑ์' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'ประวัติการทำรายการ' })).toBeVisible();
});
