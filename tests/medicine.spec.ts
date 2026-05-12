import { test, expect } from '@playwright/test';
import { hasStaffCredentials, loginAsStaff, STAFF_ROLE } from './utils/auth';

const isKitchenRole = STAFF_ROLE === 'kitchen';
const isAdminRole = STAFF_ROLE === 'admin';

test('medicine page renders', async ({ page }) => {
  test.skip(!hasStaffCredentials, 'Missing E2E_STAFF_USERNAME or E2E_STAFF_PASSWORD');
  test.skip(isKitchenRole || isAdminRole, 'Role does not have medicine access');

  await loginAsStaff(page);
  await page.goto('/medicine');

  await expect(page.getByRole('heading', { name: 'จัดการยา' })).toBeVisible();
});
