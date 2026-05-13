import { test, expect } from '@playwright/test';
import { hasStaffCredentials, hasAdminCredentials, loginAsStaff, loginAsAdmin, STAFF_ROLE } from './utils/auth';

// ===== Staff Auth Tests =====
test.describe('Auth — Staff', () => {
  test('unauthenticated users are redirected to login page', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole('heading', { name: 'เข้าสู่ระบบ' })).toBeVisible();
  });

  test('login page renders all required fields', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('input[name="usernameOrEmail"]')).toBeVisible();
    await expect(page.locator('input[name="password"]')).toBeVisible();
    await expect(page.getByRole('button', { name: 'เข้าสู่ระบบ' })).toBeVisible();
  });

  test('wrong credentials show error message', async ({ page }) => {
    await page.goto('/login');
    await page.locator('input[name="usernameOrEmail"]').fill('wrong_user_xxx');
    await page.locator('input[name="password"]').fill('wrong_password_xxx');
    await page.getByRole('button', { name: 'เข้าสู่ระบบ' }).click();
    // ต้องยังอยู่หน้า login และมีข้อความ error
    await expect(page).toHaveURL(/\/login/);
    await expect(
      page.getByText(/รหัสผ่านไม่ถูกต้อง|ไม่พบผู้ใช้|เข้าสู่ระบบไม่สำเร็จ|Invalid/i).first()
    ).toBeVisible({ timeout: 8000 });
  });

  test('successful staff login routes to role-appropriate home', async ({ page }) => {
    test.skip(!hasStaffCredentials, 'Missing E2E_STAFF_USERNAME or E2E_STAFF_PASSWORD');
    await loginAsStaff(page);
    // Nurse → /dashboard, Admin → /admin/users, Kitchen → /manage-meal
    await expect(page).toHaveURL(/\/(dashboard|admin\/users|manage-meal)/);
  });

  test('protected routes redirect unauthenticated users to login', async ({ page }) => {
    const protectedRoutes = ['/emr', '/medicine', '/activity', '/warehouse', '/elder-info'];
    for (const route of protectedRoutes) {
      await page.goto(route);
      await expect(page).toHaveURL(/\/login/, { timeout: 8000 });
    }
  });
});

// ===== Admin Auth Tests =====
test.describe('Auth — Admin', () => {
  test('admin can login and reach admin panel', async ({ page }) => {
    test.skip(!hasAdminCredentials, 'Missing E2E_ADMIN_USERNAME or E2E_ADMIN_PASSWORD');
    await loginAsAdmin(page);
    await expect(page).toHaveURL(/\/admin\/users/);
    await expect(page.getByRole('heading', { name: 'จัดการผู้ใช้งานระบบ' })).toBeVisible({ timeout: 10000 });
  });
});
