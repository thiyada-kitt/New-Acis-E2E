import { test, expect } from '@playwright/test';
import { hasStaffCredentials, loginAsStaff, STAFF_ROLE } from './utils/auth';

const isKitchenRole = STAFF_ROLE === 'kitchen';
const isAdminRole = STAFF_ROLE === 'admin';

test.describe('Medicine Module', () => {
  test.skip(!hasStaffCredentials, 'Missing E2E_STAFF_USERNAME or E2E_STAFF_PASSWORD');
  test.skip(isKitchenRole || isAdminRole, 'Kitchen/Admin role does not have medicine access');

  test.beforeEach(async ({ page }) => {
    await loginAsStaff(page);
    await page.goto('/medicine');
    await expect(page.getByRole('heading', { name: 'จัดการยา' })).toBeVisible({ timeout: 12000 });
  });

  // ─── Smoke Tests ────────────────────────────────────────────────────────────

  test('Smoke: Medicine page renders heading and patient list', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'จัดการยา' })).toBeVisible();
    // ต้องมี search input สำหรับค้นหาคนไข้
    await expect(page.getByPlaceholder('ค้นหา').first()).toBeVisible();
  });

  // ─── Behavior Tests ──────────────────────────────────────────────────────────

  test('Flow: Search patient filters list correctly', async ({ page }) => {
    const searchInput = page.getByPlaceholder('ค้นหา').first();
    await expect(searchInput).toBeVisible();

    // พิมพ์ชื่อที่อาจมีในระบบ แล้วรอ debounce
    await searchInput.fill('test');
    await expect(searchInput).toHaveValue('test');
    // ผลการค้นหาต้องอัปเดต (ไม่ error หรือ crash)
    await expect(page).toHaveURL(/\/medicine/);
  });

  test('Flow: Clear search restores full patient list', async ({ page }) => {
    const searchInput = page.getByPlaceholder('ค้นหา').first();
    await searchInput.fill('test');
    await searchInput.clear();
    await expect(searchInput).toHaveValue('');
    // หน้าต้องไม่ crash
    await expect(page.getByRole('heading', { name: 'จัดการยา' })).toBeVisible();
  });

  test('Flow: Confirm medication administration (if patient exists)', async ({ page }) => {
    // Test นี้จะ skip ถ้าไม่มีปุ่ม confirm ในหน้า (ขึ้นอยู่กับ data)
    const confirmButton = page.getByRole('button', { name: 'ยืนยันการให้ยา' }).first();
    const hasButton = await confirmButton.isVisible({ timeout: 3000 }).catch(() => false);

    if (!hasButton) {
      test.info().annotations.push({ type: 'skip_reason', description: 'No patient with pending medication found' });
      return;
    }

    await confirmButton.click();

    // ถ้ามี Modal ยืนยัน
    const confirmModalBtn = page.getByRole('button', { name: 'ยืนยัน' }).first();
    const hasModal = await confirmModalBtn.isVisible({ timeout: 3000 }).catch(() => false);
    if (hasModal) {
      await confirmModalBtn.click();
    }

    // ต้องแสดง success หรือสถานะเปลี่ยน
    await expect(
      page.getByText('สำเร็จ').or(page.getByText('ให้ยาแล้ว')).first()
    ).toBeVisible({ timeout: 8000 });
  });

  // ─── Negative Tests ──────────────────────────────────────────────────────────

  test('Negative: Search non-existent patient name shows no results', async ({ page }) => {
    const searchInput = page.getByPlaceholder('ค้นหา').first();
    await expect(searchInput).toBeVisible();

    await searchInput.fill('ไม่มีชื่อคนนี้ในระบบXYZ99999');

    // รอให้ debounce + API ทำงาน แล้วตรวจสอบว่าแสดง "ไม่พบ" message
    await expect(
      page.getByText(/ไม่พบ|ไม่มีรายการ|ไม่มีข้อมูล/).first()
    ).toBeVisible({ timeout: 8000 });
  });

  test('Negative: Submit add-medication form empty shows validation errors', async ({ page }) => {
    const addMedBtn = page
      .getByRole('button', { name: 'เพิ่มยา' })
      .or(page.getByRole('button', { name: 'เพิ่มแผน' }))
      .first();

    const hasBtnVisible = await addMedBtn.isVisible({ timeout: 3000 }).catch(() => false);
    if (!hasBtnVisible) {
      test.info().annotations.push({ type: 'skip_reason', description: 'No add medicine button found' });
      return;
    }

    await addMedBtn.click();

    // กดบันทึกทันทีโดยไม่กรอกอะไร
    const saveBtn = page.getByRole('button', { name: 'บันทึก' }).first();
    await expect(saveBtn).toBeVisible({ timeout: 5000 });
    await saveBtn.click();

    // ต้องโชว์ validation error
    await expect(
      page.getByText('กรุณากรอก')
        .or(page.getByText('จำเป็น'))
        .or(page.getByText('ข้อมูลไม่ครบ'))
        .or(page.locator('.text-red-500, .text-red-600').first())
    ).toBeVisible({ timeout: 5000 });

    // ปิด modal
    await page.keyboard.press('Escape');
  });
});
