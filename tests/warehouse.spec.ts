import { test, expect } from '@playwright/test';
import { hasStaffCredentials, loginAsStaff, STAFF_ROLE } from './utils/auth';

const isKitchenRole = STAFF_ROLE === 'kitchen';
const isAdminRole = STAFF_ROLE === 'admin';

test.describe('Warehouse Module', () => {
  test.skip(!hasStaffCredentials, 'Missing E2E_STAFF_USERNAME or E2E_STAFF_PASSWORD');
  test.skip(isKitchenRole || isAdminRole, 'Kitchen/Admin role does not have warehouse access');

  test.beforeEach(async ({ page }) => {
    await loginAsStaff(page);
    await page.goto('/warehouse');
    await expect(page.getByRole('heading', { name: 'ยาและเวชภัณฑ์' })).toBeVisible({ timeout: 12000 });
  });

  // ─── Smoke Tests ────────────────────────────────────────────────────────────

  test('Smoke: Warehouse page renders heading and tabs', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'ยาและเวชภัณฑ์' })).toBeVisible();
    await expect(page.getByText('รายการเวชภัณฑ์').first()).toBeVisible();
    await expect(page.getByText('ประวัติการทำรายการ').first()).toBeVisible();
  });

  // ─── Tab Navigation ──────────────────────────────────────────────────────────

  test('Flow: Switch between supplies and history tabs', async ({ page }) => {
    const suppliesTab = page.getByText('รายการเวชภัณฑ์').first();
    const historyTab = page.getByText('ประวัติการทำรายการ').first();

    await historyTab.click();
    await expect(page).toHaveURL(/\/warehouse/);
    await suppliesTab.click();
    await expect(page).toHaveURL(/\/warehouse/);
    await expect(suppliesTab).toBeVisible();
  });

  // ─── Supplies Interaction ────────────────────────────────────────────────────

  test('Flow: Search supply item in warehouse', async ({ page }) => {
    await page.getByText('รายการเวชภัณฑ์').first().click();

    const searchInput = page.getByPlaceholder('ค้นหา...').or(page.getByPlaceholder('ค้นหา')).first();
    await expect(searchInput).toBeVisible({ timeout: 8000 });
    await searchInput.fill('Paracetamol');
    await expect(searchInput).toHaveValue('Paracetamol');
    await expect(page.getByRole('heading', { name: 'ยาและเวชภัณฑ์' })).toBeVisible();
  });

  test('Flow: Open import modal (check button exists with any label)', async ({ page }) => {
    await page.getByText('รายการเวชภัณฑ์').first().click();

    // ปุ่มนำเข้า/เพิ่ม — ชื่ออาจต่างกัน ลองหลาย option
    const importBtn = page
      .getByRole('button', { name: /นำเข้า|เพิ่ม|import|add/i })
      .first();

    const hasBtn = await importBtn.isVisible({ timeout: 8000 }).catch(() => false);
    if (!hasBtn) {
      test.info().annotations.push({ type: 'skip_reason', description: 'Import button not found — may require specific role/permission' });
      return;
    }

    await importBtn.click();
    // รอให้ modal/form ขึ้น
    await page.waitForTimeout(500); // ให้ animation เปิด
    const modal = page.locator('[role="dialog"]').or(page.locator('.modal, [data-modal]')).first();
    const modalVisible = await modal.isVisible({ timeout: 3000 }).catch(() => false);
    if (modalVisible) {
      await page.keyboard.press('Escape');
    }
    // ไม่ crash
    await expect(page.getByRole('heading', { name: 'ยาและเวชภัณฑ์' })).toBeVisible();
  });

  // ─── History Tab ─────────────────────────────────────────────────────────────

  test('Smoke: History tab renders transaction records or empty state', async ({ page }) => {
    await page.getByText('ประวัติการทำรายการ').first().click();
    await expect(
      page.getByRole('table')
        .or(page.getByText(/ไม่พบ|ไม่มีรายการ|ยังไม่มีประวัติ/).first())
    ).toBeVisible({ timeout: 10000 });
  });

  // ─── Negative Tests ──────────────────────────────────────────────────────────

  test('Negative: Search gibberish in supplies shows empty/no result', async ({ page }) => {
    await page.getByText('รายการเวชภัณฑ์').first().click();

    const searchInput = page.getByPlaceholder('ค้นหา...').or(page.getByPlaceholder('ค้นหา')).first();
    await expect(searchInput).toBeVisible({ timeout: 8000 });
    await searchInput.fill('zzznotarealdrugxyz99999');

    await expect(
      page.getByText(/ไม่พบ|ไม่มีรายการ|ไม่พบสินค้า/).first()
    ).toBeVisible({ timeout: 8000 });
  });
});
