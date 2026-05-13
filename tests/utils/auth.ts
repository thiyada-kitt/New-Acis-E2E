import { expect, type Page } from '@playwright/test';

export const NURSE_USERNAME = process.env.E2E_NURSE_USERNAME || process.env.E2E_STAFF_USERNAME || '';
export const NURSE_PASSWORD = process.env.E2E_NURSE_PASSWORD || process.env.E2E_STAFF_PASSWORD || '';

export const ADMIN_USERNAME = process.env.E2E_ADMIN_USERNAME || '';
export const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || '';

export const KITCHEN_USERNAME = process.env.E2E_KITCHEN_USERNAME || '';
export const KITCHEN_PASSWORD = process.env.E2E_KITCHEN_PASSWORD || '';

export const hasNurseCredentials = Boolean(NURSE_USERNAME && NURSE_PASSWORD);
export const hasAdminCredentials = Boolean(ADMIN_USERNAME && ADMIN_PASSWORD);
export const hasKitchenCredentials = Boolean(KITCHEN_USERNAME && KITCHEN_PASSWORD);

/**
 * Role ของ staff ที่ใช้ทดสอบ — อ่านจาก env เพื่อให้ role-based skip ทำงานถูกต้อง
 * ค่าที่รองรับ: 'nurse' | 'admin' | 'kitchen'
 */
export const STAFF_ROLE = (process.env.E2E_STAFF_ROLE || 'nurse') as 'nurse' | 'admin' | 'kitchen';

// Helper function to handle the login form
async function performLogin(page: Page, username: string, password: string, expectedUrlRegex: RegExp) {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'เข้าสู่ระบบ' })).toBeVisible({ timeout: 10000 });
  await page.locator('input[name="usernameOrEmail"]').fill(username);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole('button', { name: 'เข้าสู่ระบบ' }).click();
  await page.waitForURL(expectedUrlRegex, { timeout: 15000 });
}

export async function loginAsNurse(page: Page) {
  await performLogin(page, NURSE_USERNAME, NURSE_PASSWORD, /\/(dashboard|emr)/);
}

export async function loginAsAdmin(page: Page) {
  await performLogin(page, ADMIN_USERNAME, ADMIN_PASSWORD, /\/admin\/users/);
}

export async function loginAsKitchen(page: Page) {
  await performLogin(page, KITCHEN_USERNAME, KITCHEN_PASSWORD, /\/manage-meal/);
}

// Backward compatibility aliases
export const STAFF_USERNAME = NURSE_USERNAME;
export const STAFF_PASSWORD = NURSE_PASSWORD;
export const hasStaffCredentials = hasNurseCredentials;
export const loginAsStaff = loginAsNurse;
