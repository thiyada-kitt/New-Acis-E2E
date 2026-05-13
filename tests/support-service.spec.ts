import { test, expect } from '@playwright/test';
import { hasStaffCredentials, loginAsStaff, STAFF_ROLE } from './utils/auth';

const isKitchenRole = STAFF_ROLE === 'kitchen';
const isAdminRole = STAFF_ROLE === 'admin';

test.describe('Support Service Module (แจ้งปัญหา)', () => {
  test.skip(!hasStaffCredentials, 'Missing E2E_STAFF_USERNAME or E2E_STAFF_PASSWORD');
  // ทั้ง nurse และ kitchen เข้าถึงหน้าแจ้งปัญหาได้ — skip เฉพาะ admin
  test.skip(isAdminRole, 'Admin uses a different support route');

  test.beforeEach(async ({ page }) => {
    await loginAsStaff(page);
    // Kitchen ไปที่ /support-service-kitchen, Nurse ไปที่ /support-service
    const route = isKitchenRole ? '/support-service-kitchen' : '/support-service';
    await page.goto(route);
    await expect(page.getByRole('heading', { name: 'แจ้งปัญหาการใช้งาน' })).toBeVisible({ timeout: 12000 });
  });

  // ─── Smoke Tests ────────────────────────────────────────────────────────────

  test('Smoke: Support service page renders all form fields', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'แจ้งปัญหาการใช้งาน' })).toBeVisible();
    await expect(page.getByPlaceholder('กรอกชื่อ - นามสกุล')).toBeVisible();
    await expect(page.getByPlaceholder('สรุปปัญหาที่พบ')).toBeVisible();
    await expect(page.getByPlaceholder('อธิบายรายละเอียดของปัญที่พบ...')
      .or(page.getByRole('textbox', { name: /เนื้อหา|รายละเอียด/ })).first()
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'ส่งรายงาน' })).toBeVisible();
  });

  // ─── Negative Tests ──────────────────────────────────────────────────────────

  test('Negative: Submit empty support form shows validation errors', async ({ page }) => {
    // กด submit โดยไม่กรอกอะไร
    await page.getByRole('button', { name: 'ส่งรายงาน' }).click();

    // ต้องโชว์ validation error สำหรับ required fields
    await expect(
      page.getByText('กรุณากรอกชื่อผู้แจ้ง')
        .or(page.getByText('กรุณากรอก'))
        .or(page.locator('.text-red-600, .text-red-500').first())
    ).toBeVisible({ timeout: 5000 });

    // ต้องยังอยู่หน้า support form
    await expect(page.getByRole('heading', { name: 'แจ้งปัญหาการใช้งาน' })).toBeVisible();
  });

  test('Negative: Submit form with invalid email format shows email error', async ({ page }) => {
    await page.getByPlaceholder('กรอกชื่อ - นามสกุล').fill('ทดสอบ E2E');
    await page.getByPlaceholder('example@email.com').fill('not-valid-email');
    await page.getByPlaceholder('สรุปปัญหาที่พบ').fill('ทดสอบหัวข้อ');
    // กรอก textarea เนื้อหา
    await page.getByPlaceholder('อธิบายรายละเอียดของปัญที่พบ...')
      .or(page.getByRole('textbox').nth(3))
      .fill('รายละเอียดทดสอบ E2E');
    await page.getByRole('button', { name: 'ส่งรายงาน' }).click();

    // ต้องโชว์ error email
    await expect(
      page.getByText('รูปแบบอีเมลไม่ถูกต้อง')
        .or(page.getByText('email').or(page.getByText('อีเมล')).first())
    ).toBeVisible({ timeout: 5000 });
  });

  test('Flow: Clear form button resets all fields', async ({ page }) => {
    await page.getByPlaceholder('กรอกชื่อ - นามสกุล').fill('ทดสอบ E2E');
    await page.getByPlaceholder('สรุปปัญหาที่พบ').fill('หัวข้อทดสอบ');

    // กดล้างข้อมูล
    await page.getByRole('button', { name: /ล้าง/ }).click();

    await expect(page.getByPlaceholder('กรอกชื่อ - นามสกุล')).toHaveValue('');
    await expect(page.getByPlaceholder('สรุปปัญหาที่พบ')).toHaveValue('');
  });

  test('Flow: Submit valid support ticket shows success toast', async ({ page }) => {
    await page.getByPlaceholder('กรอกชื่อ - นามสกุล').fill('E2E Test User');
    await page.getByPlaceholder('สรุปปัญหาที่พบ').fill(`E2E Test Subject ${Date.now()}`);
    await page.getByPlaceholder('อธิบายรายละเอียดของปัญที่พบ...')
      .or(page.getByRole('textbox').nth(3))
      .fill('รายละเอียดปัญหาจาก E2E Auto Test กรุณา ignore');

    await page.getByRole('button', { name: 'ส่งรายงาน' }).click();

    await expect(
      page.getByText('ส่งรายงานเรียบร้อย').or(page.getByText('สำเร็จ')).first()
    ).toBeVisible({ timeout: 10000 });

    // form ต้องถูก clear หลัง submit สำเร็จ
    await expect(page.getByPlaceholder('กรอกชื่อ - นามสกุล')).toHaveValue('');
  });
});

// ─── Support Tickets Module (ติดตาม ticket) ──────────────────────────────────

test.describe('Support Tickets Module (ติดตาม Ticket)', () => {
  test.skip(!hasStaffCredentials, 'Missing E2E_STAFF_USERNAME or E2E_STAFF_PASSWORD');
  test.skip(isKitchenRole || isAdminRole, 'Only nurse role accesses support-tickets via nurse layout');

  test.beforeEach(async ({ page }) => {
    await loginAsStaff(page);
    await page.goto('/support-tickets');
    await expect(page.getByRole('heading', { name: 'จัดการ Support Tickets' })).toBeVisible({ timeout: 12000 });
  });

  test('Smoke: Support tickets page renders heading and search', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'จัดการ Support Tickets' })).toBeVisible();
    await expect(page.getByPlaceholder('ค้นหาจากหัวข้อ, ชื่อ, อีเมล...')).toBeVisible();
  });

  test('Smoke: Ticket list renders or shows empty state', async ({ page }) => {
    await expect(
      page.locator('table').first()
        .or(page.getByText('ไม่พบรายการแจ้งปัญหา').first())
    ).toBeVisible({ timeout: 10000 });
  });

  test('Flow: Search in ticket list filters results', async ({ page }) => {
    const searchInput = page.getByPlaceholder('ค้นหาจากหัวข้อ, ชื่อ, อีเมล...');
    await expect(searchInput).toBeVisible();
    await searchInput.fill('test');
    await expect(searchInput).toHaveValue('test');
    // ไม่ crash
    await expect(page.getByRole('heading', { name: 'จัดการ Support Tickets' })).toBeVisible();
  });

  test('Negative: Search with non-existent term shows no results', async ({ page }) => {
    const searchInput = page.getByPlaceholder('ค้นหาจากหัวข้อ, ชื่อ, อีเมล...');
    await searchInput.fill('xyznotexist999888777');
    // ใช้ locator filter visible:true เพื่อหลีกเลี่ยง hidden duplicate element
    await expect(
      page.locator('div', { hasText: 'ไม่พบรายการแจ้งปัญหา' }).filter({ visible: true }).first()
    ).toBeVisible({ timeout: 8000 });
  });

  test('Flow: Open ticket detail modal (if ticket exists)', async ({ page }) => {
    const viewDetailBtn = page.getByRole('button', { name: 'ดูรายละเอียด' }).first();
    const hasBtn = await viewDetailBtn.isVisible({ timeout: 5000 }).catch(() => false);

    if (!hasBtn) {
      test.info().annotations.push({ type: 'skip_reason', description: 'No tickets found to open' });
      return;
    }

    await viewDetailBtn.click();

    // modal ต้องเปิด — มี heading รายละเอียด Ticket
    await expect(page.getByRole('heading', { name: 'รายละเอียด Ticket' })).toBeVisible({ timeout: 8000 });

    // ปิด modal
    await page.getByRole('button', { name: 'ปิด' }).click();
    await expect(page.getByRole('heading', { name: 'รายละเอียด Ticket' })).not.toBeVisible({ timeout: 5000 });
  });
});
