import { test, expect } from '@playwright/test';
import { hasKitchenCredentials, loginAsKitchen } from './utils/auth';

test.describe('Kitchen Module', () => {
  test.skip(!hasKitchenCredentials, 'Missing E2E_KITCHEN_USERNAME or E2E_KITCHEN_PASSWORD');

  test.beforeEach(async ({ page }) => {
    await loginAsKitchen(page);
    await page.goto('/manage-meal');
    await expect(page.getByRole('heading', { name: 'จัดการมื้ออาหาร' })).toBeVisible({ timeout: 12000 });
  });

  // ─── Smoke Tests ────────────────────────────────────────────────────────────

  test('Smoke: Kitchen manage-meal page renders heading', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'จัดการมื้ออาหาร' })).toBeVisible();
  });

  test('Smoke: Meal tabs (มื้อเช้า/กลางวัน/เย็น) render', async ({ page }) => {
    // ใช้ exact:true เพราะ 'มื้อเช้า' match กับ 'บันทึกมื้อเช้า' ด้วย → strict mode
    await expect(page.getByRole('button', { name: 'มื้อเช้า', exact: true })).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('button', { name: 'มื้อกลางวัน', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'มื้อเย็น', exact: true })).toBeVisible();
  });

  // ─── Tab / Filter Interaction ─────────────────────────────────────────────

  test('Flow: Switch between meal tabs', async ({ page }) => {
    await page.getByRole('button', { name: 'มื้อกลางวัน', exact: true }).click();
    // ปุ่ม บันทึก จะเปลี่ยนชื่อตาม active tab
    await expect(page.getByRole('button', { name: /บันทึกมื้อกลางวัน/ })).toBeVisible();

    await page.getByRole('button', { name: 'มื้อเย็น', exact: true }).click();
    await expect(page.getByRole('button', { name: /บันทึกมื้อเย็น/ })).toBeVisible();

    await page.getByRole('button', { name: 'มื้อเช้า', exact: true }).click();
    await expect(page.getByRole('button', { name: /บันทึกมื้อเช้า/ })).toBeVisible();
  });

  test('Flow: Click history button navigates to meal history', async ({ page }) => {
    const historyBtn = page.getByRole('button', { name: /รายการแผนอาหารที่บันทึก/ });
    await expect(historyBtn).toBeVisible({ timeout: 8000 });
    await historyBtn.click();
    // รอ heading ของ history view
    await expect(
      page.getByRole('heading', { name: 'รายการแผนอาหารที่บันทึก' })
    ).toBeVisible({ timeout: 8000 });
  });

  test('Negative: Submit meal without selecting menu shows error', async ({ page }) => {
    // กดบันทึกโดยไม่เลือกเมนู — ปุ่มมีชื่อ "บันทึกมื้อเช้า" ตาม active tab
    const saveBtn = page.getByRole('button', { name: /บันทึกมื้อเช้า/ });
    await expect(saveBtn).toBeVisible({ timeout: 8000 });
    await saveBtn.click();

    // FE ใช้ showToast เพื่อแสดง error — รอ toast ขึ้น
    await expect(
      page.getByText(/กรุณาเลือกเมนูหลัก|เกิดข้อผิดพลาด/).first()
    ).toBeVisible({ timeout: 8000 });
  });

  // ─── Kitchen Support Service ──────────────────────────────────────────────

  test('Smoke: Kitchen support service page renders', async ({ page }) => {
    await page.goto('/support-service-kitchen');
    await expect(page.getByRole('heading', { name: 'แจ้งปัญหาการใช้งาน' })).toBeVisible({ timeout: 12000 });
    await expect(page.getByPlaceholder('กรอกชื่อ - นามสกุล')).toBeVisible();
    await expect(page.getByRole('button', { name: 'ส่งรายงาน' })).toBeVisible();
  });

  test('Negative: Submit empty kitchen support form shows errors', async ({ page }) => {
    await page.goto('/support-service-kitchen');
    await expect(page.getByRole('button', { name: 'ส่งรายงาน' })).toBeVisible({ timeout: 12000 });
    await page.getByRole('button', { name: 'ส่งรายงาน' }).click();
    await expect(
      page.getByText('กรุณากรอกชื่อผู้แจ้ง')
        .or(page.getByText('กรุณากรอก'))
        .or(page.locator('.text-red-600, .text-red-500').first())
    ).toBeVisible({ timeout: 5000 });
  });
});
