import { test, expect } from '@playwright/test';

const relativeResidentId = process.env.E2E_RELATIVE_RESIDENT_ID || '';
const relativeToken = process.env.E2E_RELATIVE_TOKEN || '';
const relativePassword = process.env.E2E_RELATIVE_PASSWORD || '';
const hasRelativeCredentials = Boolean(relativeResidentId && relativePassword);

test('relative login requires portal params', async ({ page }) => {
  await page.goto('/relative/login');
  await expect(page.getByText('ไม่พบข้อมูลลิงก์สำหรับเข้าสู่ระบบ กรุณากดลิงก์จากระบบเจ้าหน้าที่อีกครั้ง')).toBeVisible();
  await expect(page.getByRole('button', { name: 'เข้าสู่ระบบ' })).toBeDisabled();
});

test('relative portal login works with valid params', async ({ page }) => {
  test.skip(!hasRelativeCredentials, 'Missing E2E_RELATIVE_RESIDENT_ID or E2E_RELATIVE_PASSWORD');

  const params = new URLSearchParams({ resident_id: relativeResidentId });
  if (relativeToken) {
    params.set('token', relativeToken);
  }

  await page.goto(`/relative/login?${params.toString()}`);
  await page.locator('input[name="password"]').fill(relativePassword);
  await page.getByRole('button', { name: 'เข้าสู่ระบบ' }).click();
  await page.waitForURL(/\/relative\/(dashboard|consent)/);
  await expect(page).toHaveURL(/\/relative\/(dashboard|consent)/);
});
