import { test, expect } from '@playwright/test';
import { hasStaffCredentials, loginAsStaff, STAFF_ROLE } from './utils/auth';

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isKitchenRole = STAFF_ROLE === 'kitchen';

test('create and delete activity schedule', async ({ page }) => {
  test.skip(!hasStaffCredentials, 'Missing E2E_STAFF_USERNAME or E2E_STAFF_PASSWORD');
  test.skip(isKitchenRole, 'Kitchen role cannot access activity page');

  await loginAsStaff(page);
  await page.goto('/activity');

  await expect(page.getByRole('heading', { name: 'ตารางกิจกรรม' })).toBeVisible();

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
  await timeButtons.nth(0).click();
  await page.getByRole('button', { name: '09:00' }).click();
  await timeButtons.nth(1).click();
  await page.getByRole('button', { name: '10:00' }).click();

  await page.getByPlaceholder('ระบุสถานที่จัดกิจกรรม').fill('ห้องกิจกรรม');
  await page.getByPlaceholder('รายละเอียดกิจกรรม...').fill('ทดสอบ E2E');

  await page.getByRole('button', { name: 'สร้างกิจกรรม' }).click();
  await expect(page.getByText('บันทึกสำเร็จ')).toBeVisible();
  await expect(page.getByText(activityName)).toBeVisible();

  const activityCard = page
    .locator('div', { hasText: activityName })
    .filter({ has: page.getByRole('button', { name: 'ลบกิจกรรม' }) })
    .first();

  await activityCard.getByRole('button', { name: 'ลบกิจกรรม' }).click();

  const deleteModal = page.locator('div', {
    hasText: 'คุณต้องการลบกิจกรรมที่เลือกใช่หรือไม่?',
  });
  await deleteModal.getByRole('button', { name: 'ลบกิจกรรม' }).click();

  await expect(activityCard).toHaveCount(0);
});
