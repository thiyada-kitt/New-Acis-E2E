import { test, expect } from '@playwright/test';
import { hasStaffCredentials, loginAsStaff, STAFF_ROLE } from './utils/auth';

const isKitchenRole = STAFF_ROLE === 'kitchen';
const isAdminRole = STAFF_ROLE === 'admin';

test('dashboard loads and links to EMR', async ({ page }) => {
  test.skip(!hasStaffCredentials, 'Missing E2E_STAFF_USERNAME or E2E_STAFF_PASSWORD');
  test.skip(isKitchenRole || isAdminRole, 'Role does not have dashboard access');

  await loginAsStaff(page);
  await page.goto('/dashboard');

  await expect(page.getByText('ยินดีต้อนรับ')).toBeVisible();
  await expect(page.getByText('ตารางกิจกรรม')).toBeVisible();

  const emrLink = page.getByRole('link', { name: /\[ไปหน้าเวชระเบียน\]/ });
  await emrLink.click();
  await expect(page).toHaveURL(/\/emr/);
});
