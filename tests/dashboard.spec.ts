import { test, expect } from '@playwright/test';
import { hasStaffCredentials, loginAsStaff, STAFF_ROLE } from './utils/auth';

const isKitchenRole = STAFF_ROLE === 'kitchen';
const isAdminRole = STAFF_ROLE === 'admin';

test.describe('Dashboard Module', () => {
  test.skip(!hasStaffCredentials, 'Missing E2E_STAFF_USERNAME or E2E_STAFF_PASSWORD');
  test.skip(isKitchenRole || isAdminRole, 'Kitchen/Admin role does not have dashboard access');

  test.beforeEach(async ({ page }) => {
    await loginAsStaff(page);
    await page.goto('/dashboard');
    await expect(page.getByText('ยินดีต้อนรับ')).toBeVisible({ timeout: 10000 });
  });

  test('dashboard renders welcome message and activity schedule', async ({ page }) => {
    await expect(page.getByText('ยินดีต้อนรับ')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'ตารางกิจกรรม' })).toBeVisible();
  });

  test('dashboard contains link to EMR page', async ({ page }) => {
    // ลิงก์ [ไปหน้าเวชระเบียน] ต้องมีและชี้ไปยัง /emr
    const emrLink = page.getByRole('link', { name: /ไปหน้าเวชระเบียน/ });
    await expect(emrLink).toBeVisible();
    await expect(emrLink).toHaveAttribute('href', /\/emr/);
  });

  test('clicking EMR link navigates to EMR page', async ({ page }) => {
    const emrLink = page.getByRole('link', { name: /ไปหน้าเวชระเบียน/ });
    await emrLink.click();
    await expect(page).toHaveURL(/\/emr/, { timeout: 10000 });
  });
});
