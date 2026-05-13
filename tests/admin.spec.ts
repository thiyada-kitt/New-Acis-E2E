import { test, expect } from '@playwright/test';
import { hasAdminCredentials, loginAsAdmin } from './utils/auth';

test.describe('Admin Module', () => {
  test.skip(!hasAdminCredentials, 'Missing E2E_ADMIN_USERNAME or E2E_ADMIN_PASSWORD');

  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/users');
    await expect(page.getByRole('heading', { name: 'จัดการผู้ใช้งานระบบ' })).toBeVisible({ timeout: 12000 });
  });

  // ─── Users Management ────────────────────────────────────────────────────────

  test('Smoke: Admin users page renders heading and search', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'จัดการผู้ใช้งานระบบ' })).toBeVisible();
    await expect(page.locator('input[type="text"]').first()).toBeVisible();
  });

  test('Smoke: Admin users table renders or shows empty state', async ({ page }) => {
    // รอให้ loading หยุด — table ต้องขึ้น (admin จะมี user อยู่แล้ว)
    await expect(page.getByRole('table')).toBeVisible({ timeout: 10000 });
  });

  test('Flow: Search user in admin panel', async ({ page }) => {
    const searchInput = page.locator('input[type="text"]').first();
    await expect(searchInput).toBeVisible();
    await searchInput.fill('testuser');
    await expect(searchInput).toHaveValue('testuser');
    await expect(page.getByRole('heading', { name: 'จัดการผู้ใช้งานระบบ' })).toBeVisible();
  });

  test('Flow: Admin page has role filter dropdown', async ({ page }) => {
    // หน้า admin/users มี dropdown กรองบทบาท แทนปุ่มเพิ่มผู้ใช้
    const dropdown = page
      .getByRole('button', { name: /ทุกบทบาท|บทบาท|role/i })
      .or(page.locator('select').first())
      .first();
    await expect(dropdown).toBeVisible({ timeout: 8000 });
  });

  // ─── Register Approvals ──────────────────────────────────────────────────────

  test('Smoke: Register approvals page renders heading', async ({ page }) => {
    await page.goto('/admin/register-approvals');
    // รอ heading เฉพาะ — หลีกเลี่ยง strict mode จาก .or() chain
    await expect(page.getByRole('heading', { name: 'อนุมัติการสมัครใช้งาน' })).toBeVisible({ timeout: 12000 });
  });

  test('Smoke: Register approvals table or empty state', async ({ page }) => {
    await page.goto('/admin/register-approvals');
    await expect(page.getByRole('heading', { name: 'อนุมัติการสมัครใช้งาน' })).toBeVisible({ timeout: 12000 });
    // ใช้ table.first() เพราะ strict mode จะ fail หาก .or() resolve หลาย element
    await expect(
      page.getByRole('table').first()
    ).toBeVisible({ timeout: 10000 });
  });

  // ─── Relative Users ──────────────────────────────────────────────────────────

  test('Smoke: Relative users page renders heading', async ({ page }) => {
    await page.goto('/admin/relative-users');
    await expect(page.getByRole('heading', { name: 'จัดการบัญชีญาติ' })).toBeVisible({ timeout: 12000 });
  });

  test('Smoke: Relative users table renders', async ({ page }) => {
    await page.goto('/admin/relative-users');
    await expect(page.getByRole('heading', { name: 'จัดการบัญชีญาติ' })).toBeVisible({ timeout: 12000 });
    // table เสมอ แม้ empty ก็ยังมี table structure
    await expect(
      page.getByRole('table').first()
    ).toBeVisible({ timeout: 10000 });
  });

  // ─── Audit Logs ──────────────────────────────────────────────────────────────

  test('Smoke: Audit logs page renders heading', async ({ page }) => {
    await page.goto('/admin/audit-logs');
    // ใช้ heading เฉพาะ เพื่อหลีกเลี่ยง strict mode จาก text 'ประวัติ' ใน nav
    await expect(page.getByRole('heading', { name: 'ประวัติการใช้งานระบบ' })).toBeVisible({ timeout: 12000 });
  });

  test('Smoke: Audit logs table renders', async ({ page }) => {
    await page.goto('/admin/audit-logs');
    await expect(page.getByRole('heading', { name: 'ประวัติการใช้งานระบบ' })).toBeVisible({ timeout: 12000 });
    await expect(page.getByRole('table')).toBeVisible({ timeout: 10000 });
  });
});
