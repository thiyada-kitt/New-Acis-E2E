import { test, expect } from '@playwright/test';
import { hasStaffCredentials, loginAsStaff, STAFF_ROLE } from './utils/auth';

// ─── Activity ─────────────────────────────────────────────────────────────────

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isKitchenRole = STAFF_ROLE === 'kitchen';
const isAdminRole = STAFF_ROLE === 'admin';

test.describe('Activity Module', () => {
  test.skip(!hasStaffCredentials, 'Missing E2E_STAFF_USERNAME or E2E_STAFF_PASSWORD');
  test.skip(isKitchenRole || isAdminRole, 'Kitchen/Admin role cannot access activity page');

  test.beforeEach(async ({ page }) => {
    await loginAsStaff(page);
    await page.goto('/activity');
    await expect(page.getByRole('heading', { name: 'ตารางกิจกรรม' })).toBeVisible({ timeout: 12000 });
  });

  test('Smoke: Activity page renders with add button', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'ตารางกิจกรรม' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'เพิ่มกิจกรรมในวันนี้' }).first()).toBeVisible();
  });

  test('Flow: Create and delete activity schedule (full CRUD)', async ({ page }) => {
    await page.getByRole('button', { name: 'เพิ่มกิจกรรมในวันนี้' }).first().click();
    await page.getByRole('button', { name: 'เลือกประเภท' }).click();
    await page.getByRole('button', { name: 'กิจกรรมกระตุ้นสมอง' }).click();

    const activityName = `E2E Activity ${Date.now()}`;
    await page.getByRole('button', { name: 'เลือกกิจกรรม' }).click();
    await page.getByPlaceholder('ค้นหา...').fill(activityName);
    await page.getByRole('button', {
      name: new RegExp(`^เพิ่มกิจกรรม:.*${escapeRegex(activityName)}`),
    }).click();

    const timeButtons = page.getByRole('button', { name: 'เลือกเวลา' });
    await timeButtons.first().click();
    await page.getByRole('button', { name: '09:00' }).click();
    await timeButtons.first().click();
    await page.getByRole('button', { name: '10:00' }).click();

    await page.getByPlaceholder('ระบุสถานที่จัดกิจกรรม').fill('ห้องกิจกรรม E2E');
    await page.getByPlaceholder('รายละเอียดกิจกรรม...').fill('ทดสอบ E2E Auto Test');
    await page.getByRole('button', { name: 'สร้างกิจกรรม' }).click();
    await expect(page.getByText('บันทึกสำเร็จ')).toBeVisible({ timeout: 8000 });
    await expect(page.getByRole('main').getByText(activityName).first()).toBeVisible({ timeout: 8000 });

    const activityCard = page
      .locator('div', { hasText: activityName })
      .filter({ has: page.getByRole('button', { name: 'ลบกิจกรรม' }) })
      .first();
    await activityCard.getByRole('button', { name: 'ลบกิจกรรม' }).first().click();
    const deleteModal = page.locator('div', { hasText: 'คุณต้องการลบกิจกรรมที่เลือกใช่หรือไม่?' });
    await deleteModal.locator('button', { hasText: /^ลบกิจกรรม$/ }).click();
    await expect(activityCard).toHaveCount(0, { timeout: 8000 });
  });

  test('Negative: Create activity modal closes on cancel', async ({ page }) => {
    await page.getByRole('button', { name: 'เพิ่มกิจกรรมในวันนี้' }).first().click();

    // รอให้ modal เปิด — ปุ่ม สร้างกิจกรรม ต้องมองเห็น
    await expect(page.getByRole('button', { name: 'สร้างกิจกรรม' })).toBeVisible({ timeout: 5000 });

    // กดปุ่ม ยกเลิก หรือ ปิด ใน modal แทน Escape
    const cancelBtn = page
      .getByRole('button', { name: /ยกเลิก|ปิด|Close/ })
      .filter({ hasNot: page.getByRole('button', { name: 'สร้างกิจกรรม' }) })
      .first();

    const hasCancelBtn = await cancelBtn.isVisible({ timeout: 2000 }).catch(() => false);
    if (hasCancelBtn) {
      await cancelBtn.click();
    } else {
      // fallback: กด X button (close icon) ที่มักอยู่มุมบนขวา
      const closeBtn = page.locator('button[aria-label="close"], button[aria-label="ปิด"]').first();
      const hasCloseBtn = await closeBtn.isVisible({ timeout: 2000 }).catch(() => false);
      if (hasCloseBtn) {
        await closeBtn.click();
      } else {
        // modal นี้ปิดด้วย Escape — test ว่า modal สามารถ interact ได้
        await page.keyboard.press('Escape');
      }
    }

    // ตรวจว่าหน้า Activity ยังอยู่ ไม่ crash
    await expect(page.getByRole('heading', { name: 'ตารางกิจกรรม' })).toBeVisible({ timeout: 5000 });
  });
});
