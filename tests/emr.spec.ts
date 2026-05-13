import { test, expect } from '@playwright/test';
import { hasStaffCredentials, loginAsStaff, STAFF_ROLE } from './utils/auth';

const isKitchenRole = STAFF_ROLE === 'kitchen';
const isAdminRole = STAFF_ROLE === 'admin';

test.describe('EMR Module', () => {
  test.skip(!hasStaffCredentials, 'Missing E2E_STAFF_USERNAME or E2E_STAFF_PASSWORD');
  test.skip(isKitchenRole || isAdminRole, 'Kitchen/Admin role does not have EMR access');

  test.beforeEach(async ({ page }) => {
    await loginAsStaff(page);
    await page.goto('/emr');
    await expect(page.getByRole('button', { name: 'รายคน' })).toBeVisible({ timeout: 12000 });
  });

  // ─── Smoke Tests ────────────────────────────────────────────────────────────

  test('Smoke: EMR list page renders with mode toggle buttons', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'รายคน' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'ดูรวม' })).toBeVisible();
  });

  test('Smoke: Switch between รายคน and ดูรวม views', async ({ page }) => {
    await page.getByRole('button', { name: 'ดูรวม' }).click();
    await expect(page).toHaveURL(/\/emr/);
    await expect(page.getByRole('button', { name: 'รายคน' })).toBeVisible();
    await page.getByRole('button', { name: 'รายคน' }).click();
    await expect(page.getByRole('button', { name: 'ดูรวม' })).toBeVisible();
  });

  // ─── Individual EMR View ─────────────────────────────────────────────────────

  /**
   * IndividualView ใช้ <tr onClick={handleRowClick}> — cursor-pointer row
   * ไม่มี <a href> และไม่มีปุ่ม "ดูรายละเอียด"
   */
  async function navigateToFirstPatient(page: import('@playwright/test').Page) {
    await page.getByRole('button', { name: 'รายคน' }).click();
    // รอ table โหลด
    const tableRow = page.locator('table tbody tr.cursor-pointer, table tbody tr[class*="cursor-pointer"]').first();
    return tableRow;
  }

  test('Flow: Navigate to individual patient EMR and check detail tabs', async ({ page }) => {
    const row = await navigateToFirstPatient(page);
    const isVisible = await row.isVisible({ timeout: 12000 }).catch(() => false);

    if (!isVisible) {
      test.info().annotations.push({ type: 'skip_reason', description: 'No patient rows in EMR individual view' });
      return;
    }

    await row.click();
    await expect(page).toHaveURL(/\/emr\/.+/, { timeout: 10000 });
    await expect(page.getByRole('heading', { name: 'เวชระเบียน' })).toBeVisible({ timeout: 10000 });

    const expectedTabs = ['สัญญาณชีพ', 'กราฟ', 'คำสั่งแพทย์', 'บันทึกพยาบาล', 'ทำแผล', 'บันทึกสำหรับญาติ'];
    for (const tabLabel of expectedTabs) {
      await expect(page.getByRole('button', { name: tabLabel })).toBeVisible();
    }
  });

  test('Flow: Switch tabs on individual EMR page', async ({ page }) => {
    const row = await navigateToFirstPatient(page);
    const isVisible = await row.isVisible({ timeout: 12000 }).catch(() => false);

    if (!isVisible) {
      test.info().annotations.push({ type: 'skip_reason', description: 'No patient rows in EMR individual view' });
      return;
    }

    await row.click();
    await expect(page).toHaveURL(/\/emr\/.+/, { timeout: 10000 });
    await expect(page.getByRole('button', { name: 'สัญญาณชีพ' })).toBeVisible({ timeout: 10000 });

    const tabsToClick = ['กราฟ', 'คำสั่งแพทย์', 'บันทึกพยาบาล', 'ทำแผล', 'บันทึกสำหรับญาติ', 'สัญญาณชีพ'];
    for (const tabName of tabsToClick) {
      await page.getByRole('button', { name: tabName }).click();
      await expect(page).toHaveURL(/\/emr\/.+/);
    }
  });

  test('Flow: Back button returns to EMR list', async ({ page }) => {
    const row = await navigateToFirstPatient(page);
    const isVisible = await row.isVisible({ timeout: 12000 }).catch(() => false);

    if (!isVisible) {
      test.info().annotations.push({ type: 'skip_reason', description: 'No patient rows in EMR individual view' });
      return;
    }

    await row.click();
    await expect(page).toHaveURL(/\/emr\/.+/, { timeout: 10000 });
    await page.getByRole('button', { name: 'ย้อนกลับ' }).click();
    await expect(page).toHaveURL(/\/emr$/, { timeout: 8000 });
  });

  // ─── Negative Tests ──────────────────────────────────────────────────────────

  test('Negative: Search for non-existent patient shows no results', async ({ page }) => {
    await page.getByRole('button', { name: 'รายคน' }).click();

    // IndividualView มี input ไม่มี placeholder attribute ที่แน่นอน — ใช้ locator ตาม class
    const searchInput = page.locator(
      'input[type="text"][class*="pl-10"], input[type="text"][class*="border-gray-300"]'
    ).first();

    await expect(searchInput).toBeVisible({ timeout: 10000 });
    await searchInput.fill('ไม่มีชื่อคนนี้ในระบบXYZ99999');

    await expect(
      page.getByText(/ไม่พบข้อมูล|ไม่มีรายการ|ไม่พบผู้พัก/).first()
    ).toBeVisible({ timeout: 8000 });
  });

  test('Negative: Accessing invalid EMR id shows error state', async ({ page }) => {
    await page.goto('/emr/invalid-patient-id-that-does-not-exist-99999');
    await expect(
      page.getByText(/ไม่สามารถโหลดข้อมูล|ไม่พบรหัสผู้พัก|ไม่พบข้อมูล/).first()
    ).toBeVisible({ timeout: 10000 });
  });
});
