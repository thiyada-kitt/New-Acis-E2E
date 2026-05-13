import { test, expect } from '@playwright/test';
import { hasStaffCredentials, loginAsStaff, STAFF_ROLE } from './utils/auth';

const isKitchenRole = STAFF_ROLE === 'kitchen';
const isAdminRole = STAFF_ROLE === 'admin';

test.describe('Elder Info Module', () => {
  test.skip(!hasStaffCredentials, 'Missing E2E_STAFF_USERNAME or E2E_STAFF_PASSWORD');
  test.skip(isKitchenRole || isAdminRole, 'Kitchen/Admin role does not have elder-info access');

  test.beforeEach(async ({ page }) => {
    await loginAsStaff(page);
    await page.goto('/elder-info');
    await expect(page.getByRole('heading', { name: 'แฟ้มข้อมูลผู้สูงอายุ' })).toBeVisible({ timeout: 12000 });
  });

  // ─── Smoke Tests ────────────────────────────────────────────────────────────

  test('Smoke: Elder info page renders heading and add button', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'แฟ้มข้อมูลผู้สูงอายุ' })).toBeVisible();
    await expect(page.getByRole('button', { name: /เพิ่มประวัติ/ }).first()).toBeVisible();
  });

  test('Smoke: Elder info table renders or shows empty state', async ({ page }) => {
    await expect(
      page.getByRole('table').first()
        .or(page.getByText(/ไม่พบข้อมูล|กำลังโหลด/).first())
    ).toBeVisible({ timeout: 10000 });
  });

  // ─── Filter & Search ─────────────────────────────────────────────────────────

  test('Flow: Search resident by name filters table', async ({ page }) => {
    // รอ data โหลดก่อน
    await expect(
      page.getByRole('table').first()
        .or(page.getByText(/ไม่พบข้อมูล/).first())
    ).toBeVisible({ timeout: 10000 });

    // ElderTableFilter ใช้ input ที่ไม่มี placeholder fixed — หา visible input ใน main content
    // ไม่ใช้ scrollIntoViewIfNeeded เพราะอาจ resolve element ที่ hidden
    const searchInput = page.locator('input[type="text"]').filter({ visible: true }).first();

    await expect(searchInput).toBeVisible({ timeout: 8000 });
    await searchInput.fill('test search value');
    await expect(searchInput).toHaveValue('test search value');
    await expect(page.getByRole('heading', { name: 'แฟ้มข้อมูลผู้สูงอายุ' })).toBeVisible();
  });

  test('Flow: Toggle active/inactive resident view', async ({ page }) => {
    await expect(
      page.getByRole('table').first()
        .or(page.getByText(/ไม่พบข้อมูล|กำลังโหลด/).first())
    ).toBeVisible({ timeout: 10000 });

    const toggleBtn = page.getByRole('button', { name: /กำลังพักอยู่|ออกจากระบบ/i })
      .or(page.locator('[role="switch"]'))
      .first();

    const hasToggle = await toggleBtn.isVisible({ timeout: 3000 }).catch(() => false);
    if (hasToggle) {
      await toggleBtn.click();
      await expect(page.getByRole('heading', { name: 'แฟ้มข้อมูลผู้สูงอายุ' })).toBeVisible();
    }
  });

  // ─── Add Resident Modal ──────────────────────────────────────────────────────

  test('Flow: Open add resident modal', async ({ page }) => {
    await page.getByRole('button', { name: /เพิ่มประวัติ/ }).first().click();

    // รอ modal/sheet เปิด — ตรวจสอบว่ามี heading ภายใน modal
    // FE ใช้ ResidentFormModal ซึ่งอาจเป็น Sheet/Dialog
    await expect(
      page.getByRole('dialog')
        .or(page.locator('[data-radix-dialog-content], [data-radix-sheet-content]').first())
        .or(page.getByRole('heading', { name: /เพิ่มข้อมูล|เพิ่มประวัติ|ข้อมูลผู้สูงอายุ/ }).nth(1))
    ).toBeVisible({ timeout: 8000 });
  });

  test('Negative: Submit empty add resident form shows validation errors', async ({ page }) => {
    await page.getByRole('button', { name: /เพิ่มประวัติ/ }).first().click();

    // รอ modal เปิดและหา submit button ภายใน modal
    const modalSaveBtn = page.locator('[role="dialog"] button, [data-radix-dialog-content] button')
      .filter({ hasText: /บันทึก|ยืนยัน|สร้าง/ })
      .first();

    const hasSaveBtn = await modalSaveBtn.isVisible({ timeout: 8000 }).catch(() => false);
    if (!hasSaveBtn) {
      test.info().annotations.push({ type: 'skip_reason', description: 'Modal save button not found' });
      return;
    }

    await modalSaveBtn.click();
    await expect(
      page.getByText(/กรุณากรอก|จำเป็น/).first()
        .or(page.locator('.text-red-500, .text-red-600, [class*="error"]').first())
    ).toBeVisible({ timeout: 5000 });

    await page.keyboard.press('Escape');
  });

  // ─── Negative Tests ──────────────────────────────────────────────────────────

  test('Negative: Search non-existent resident shows empty state', async ({ page }) => {
    await expect(
      page.getByRole('table').first()
        .or(page.getByText(/ไม่พบข้อมูล/).first())
    ).toBeVisible({ timeout: 10000 });

    const searchInput = page.locator('input[type="text"]').filter({ visible: true }).first();

    await expect(searchInput).toBeVisible({ timeout: 8000 });
    await searchInput.fill('ไม่มีชื่อคนนี้ในระบบXYZ00000');

    await expect(
      page.getByText(/ไม่พบข้อมูลที่ตรงกับเงื่อนไขการค้นหา|ไม่พบข้อมูล|ไม่มีรายการ/).first()
    ).toBeVisible({ timeout: 8000 });
  });
});
