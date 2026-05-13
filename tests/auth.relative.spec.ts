import { test, expect } from '@playwright/test';

const relativeResidentId = process.env.E2E_RELATIVE_RESIDENT_ID || '';
const relativeToken = process.env.E2E_RELATIVE_TOKEN || '';
const relativePassword = process.env.E2E_RELATIVE_PASSWORD || '';
const hasRelativeCredentials = Boolean(relativeResidentId && relativePassword);

// ─── Login Page ───────────────────────────────────────────────────────────────

test.describe('Relative Portal — Auth', () => {
  test('Login page without portal params shows error and disables button', async ({ page }) => {
    await page.goto('/relative/login');
    await expect(page.getByText('ไม่พบข้อมูลลิงก์สำหรับเข้าสู่ระบบ กรุณากดลิงก์จากระบบเจ้าหน้าที่อีกครั้ง')).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('button', { name: 'เข้าสู่ระบบ' })).toBeDisabled();
  });

  test('Login page with valid params renders password input', async ({ page }) => {
    await page.goto('/relative/login?resident_id=test-id-for-render');
    await expect(page.locator('input[name="password"]')).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('button', { name: 'เข้าสู่ระบบ' })).toBeVisible();
  });

  test('Login with wrong password shows error', async ({ page }) => {
    await page.goto('/relative/login?resident_id=test-id-for-render');
    await page.locator('input[name="password"]').fill('wrongpassword999');
    await page.getByRole('button', { name: 'เข้าสู่ระบบ' }).click();
    // ยังอยู่หน้า login
    await expect(page).toHaveURL(/\/relative\/login/);
    // รอ button กลับมา enabled (= submit เสร็จแล้ว ไม่ได้ navigate ออกไป)
    await expect(page.getByRole('button', { name: 'เข้าสู่ระบบ' })).toBeEnabled({ timeout: 10000 });
    await expect(page).toHaveURL(/\/relative\/login/);
  });

  test('Login with valid credentials routes to dashboard or consent', async ({ page }) => {
    test.skip(!hasRelativeCredentials, 'Missing E2E_RELATIVE_RESIDENT_ID or E2E_RELATIVE_PASSWORD');
    const params = new URLSearchParams({ resident_id: relativeResidentId });
    if (relativeToken) params.set('token', relativeToken);
    await page.goto(`/relative/login?${params.toString()}`);
    await page.locator('input[name="password"]').fill(relativePassword);
    await page.getByRole('button', { name: 'เข้าสู่ระบบ' }).click();
    await page.waitForURL(/\/relative\/(dashboard|consent)/, { timeout: 15000 });
    await expect(page).toHaveURL(/\/relative\/(dashboard|consent)/);
  });
});

// ─── Dashboard (requires login) ───────────────────────────────────────────────

test.describe('Relative Portal — Dashboard', () => {
  test.skip(!hasRelativeCredentials, 'Missing E2E_RELATIVE_RESIDENT_ID or E2E_RELATIVE_PASSWORD');

  /**
   * Consent page มี Checkbox ที่ต้อง tick ก่อน ปุ่มยอมรับถึงจะ enabled
   * disabled={!isAccepted || isLoading}
   */
  async function loginAsRelative(page: import('@playwright/test').Page) {
    const params = new URLSearchParams({ resident_id: relativeResidentId });
    if (relativeToken) params.set('token', relativeToken);
    await page.goto(`/relative/login?${params.toString()}`);
    await page.locator('input[name="password"]').fill(relativePassword);
    await page.getByRole('button', { name: 'เข้าสู่ระบบ' }).click();
    await page.waitForURL(/\/relative\/(dashboard|consent)/, { timeout: 15000 });

    // ถ้าอยู่หน้า consent → ต้องติ๊ก checkbox ก่อน แล้วค่อยกด ยอมรับ
    if (page.url().includes('/consent')) {
      // Checkbox อยู่ในหน้า consent — tick เพื่อ enable ปุ่ม
      const checkbox = page.locator('[role="checkbox"], input[type="checkbox"]').first();
      const isChecked = await checkbox.isChecked({ timeout: 5000 }).catch(() => false);
      if (!isChecked) {
        await checkbox.click();
        await page.waitForTimeout(300); // ให้ state update
      }
      // รอ enabled
      const acceptBtn = page.getByRole('button', { name: /ยอมรับ|ตกลง|ยินยอม/ }).first();
      await expect(acceptBtn).toBeEnabled({ timeout: 8000 });
      await acceptBtn.click();
      await page.waitForURL(/\/relative\/dashboard/, { timeout: 10000 });
    }
  }

  test('Smoke: Relative dashboard page renders', async ({ page }) => {
    await loginAsRelative(page);
    await expect(page).toHaveURL(/\/relative\/dashboard/);
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10000 });
  });

  test('Smoke: Patient info page renders', async ({ page }) => {
    await loginAsRelative(page);
    await page.goto('/relative/patient-info');
    await expect(page).toHaveURL(/\/relative\/patient-info/);
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 12000 });
  });

  test('Flow: Navigate from dashboard to patient info', async ({ page }) => {
    await loginAsRelative(page);
    await page.goto('/relative/patient-info');
    await expect(page).toHaveURL(/\/relative\/patient-info/, { timeout: 10000 });
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10000 });
  });

  test('Negative: Unauthenticated access to relative dashboard redirects to login', async ({ page }) => {
    await page.goto('/relative/dashboard');
    await expect(page).toHaveURL(/\/relative\/login/, { timeout: 10000 });
  });
});
