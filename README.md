# NurseElderMIS - End-to-End Testing Suite 🧪

โปรเจกต์นี้เป็นระบบ Automated End-to-End (E2E) Testing สำหรับระบบ **NurseElderMIS (ระบบจัดการศูนย์ดูแลผู้สูงอายุ)** โดยใช้ [Playwright](https://playwright.dev/) ในการทดสอบครอบคลุมทุกโมดูลการทำงานหลักของระบบ ทั้งฝั่งเจ้าหน้าที่ (Staff) และฝั่งญาติผู้ป่วย (Relative)

## 📋 ขอบเขตการทดสอบ (Test Coverage)
ชุดทดสอบครอบคลุมทั้งหมด 73 Test Cases (Pass 100%) ในโมดูลต่อไปนี้:
- **🔑 Auth Module**: ทดสอบการเข้าสู่ระบบของเจ้าหน้าที่ระดับต่างๆ (Admin, Nurse, Kitchen, Warehouse) และญาติ
- **👥 Admin Module**: การจัดการบัญชีผู้ใช้, การอนุมัติการสมัคร (Register Approvals), จัดการบัญชีญาติ และ Audit Logs
- **🏥 EMR (Electronic Medical Record)**: เวชระเบียนผู้ป่วย, การดูประวัติรายคน/ดูรวม, และการทดสอบ Tab สัญญาณชีพ กราฟ ทำแผล ฯลฯ
- **🗂️ Elder Info**: การจัดการประวัติผู้สูงอายุ, การค้นหา, การเปิดฟอร์มเพิ่มประวัติ และ Validation (Negative cases)
- **💊 Medicine Module**: การจัดยา (Medication Plan), การค้นหาผู้ป่วย, การบันทึกสถานะการให้ยา 
- **🍳 Kitchen Module**: การจัดการมื้ออาหาร, การสลับ Tab มื้อเช้า/กลางวัน/เย็น, และประวัติการบันทึกอาหาร
- **📦 Warehouse Module**: การเบิกจ่ายพัสดุ, การสลับหมวดหมู่, ประวัติการเบิกจ่าย และระบบแจ้งเตือนของใกล้หมด
- **🛠️ Support Service**: การส่ง Ticket แจ้งปัญหาการใช้งานของแต่ละแผนก และการติดตามสถานะ Ticket
- **📱 Relative Portal**: Dashboard สำหรับญาติ, หน้า Consent (ยอมรับเงื่อนไขแบบ Client-side logic), และการดูประวัติผู้สูงอายุ

## 🚀 เครื่องมือที่ต้องติดตั้ง (Prerequisites)
- [Node.js](https://nodejs.org/) (Version 18.x ขึ้นไป)
- Frontend (Next.js) และ Backend ของ NurseElderMIS จะต้องรันอยู่บนเครื่อง Localhost (โดยค่าเริ่มต้น Base URL คือ `http://localhost:3000`)

## ⚙️ การติดตั้ง (Installation)
1. ติดตั้ง Dependencies ในโฟลเดอร์โปรเจกต์ E2E:
   ```bash
   npm install
   ```
2. ติดตั้ง Browser สำหรับรันเทสต์ผ่าน Playwright:
   ```bash
   npx playwright install --with-deps
   ```
3. คัดลอกไฟล์ `.env.example` เป็น `.env` และกำหนดค่าตัวแปร (Environment Variables) สำหรับ User/Password ของแต่ละบทบาทเพื่อใช้ใน Automated Tests

## 🏃‍♂️ วิธีการรันการทดสอบ (Running Tests)

> **⚠️ ข้อควรระวัง:** ระบบนี้มีการอัปเดต State จริงบน Database (เช่น การเพิ่มข้อมูล บันทึกยา เบิกของ) จึง **จำเป็นต้องรันด้วย 1 Worker เท่านั้น** เพื่อป้องกันปัญหาข้อมูลเกิด Race Condition หรือตีกันเองระหว่าง Test

**รัน Test ทั้งระบบ (โหมด Background):**
```bash
npx playwright test --workers=1
```

**รัน Test พร้อมดูหน้าจอ UI (Headed Mode):**
*เหมาะสำหรับการ Debug หรือดู Flow การทำงานของบอท*
```bash
npx playwright test --workers=1 --headed
```

**รัน Test เฉพาะโมดูล (เช่น รันเฉพาะ EMR):**
```bash
npx playwright test tests/emr.spec.ts --workers=1
```

## 📊 การดูรายงานผลการทดสอบ (Test Reports)

หลังจากรัน Test เสร็จสิ้น Playwright จะสร้าง HTML Report ที่สวยงามให้โดยอัตโนมัติ (สามารถนำไปใส่ในเล่มรายงานโครงงานได้)
เปิดดู Report ด้วยคำสั่ง:
```bash
npx playwright show-report
```
*💡 เคล็ดลับสำหรับเล่มโครงงาน: เมื่อเปิดหน้า Report บน Browser คุณสามารถกด `Ctrl+P` (พิมพ์) เพื่อบันทึกเป็นไฟล์ PDF และนำไปแนบเป็นภาคผนวก (Appendix) ของรายงานจบได้เลย*

## 🏗️ โครงสร้างของ Project
- `tests/` - โฟลเดอร์เก็บไฟล์ Test Scripts (`.spec.ts`) ทั้งหมด แบ่งแยกตามโมดูลอย่างเป็นระเบียบ
- `tests/utils/auth.ts` - ไฟล์ Utility Functions จัดการเรื่อง Authentication Logic และ Role-based Session
- `playwright.config.ts` - ไฟล์การตั้งค่าหลักของ Playwright (กำหนด BaseURL, Timeouts, และ Reporters)

