import { expect, type Page } from '@playwright/test';

export const STAFF_USERNAME = process.env.E2E_STAFF_USERNAME || '';
export const STAFF_PASSWORD = process.env.E2E_STAFF_PASSWORD || '';
export const STAFF_ROLE = (process.env.E2E_STAFF_ROLE || '').toLowerCase();

export const hasStaffCredentials = Boolean(STAFF_USERNAME && STAFF_PASSWORD);

export async function loginAsStaff(page: Page) {
  await page.goto('/login');
  await page.locator('input[name="usernameOrEmail"]').fill(STAFF_USERNAME);
  await page.locator('input[name="password"]').fill(STAFF_PASSWORD);
  await page.getByRole('button', { name: 'เข้าสู่ระบบ' }).click();
  await page.waitForURL(/\/(dashboard|manage-meal|admin\/users)/);
  await expect(page.getByRole('link', { name: /go to dashboard/i })).toBeVisible();
}
