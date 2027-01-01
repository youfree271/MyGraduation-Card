# MyGraduation Card

เว็บแอปสร้างการ์ดแสดงความยินดีรับปริญญาออนไลน์ รองรับสมาชิกหลายคน การ์ดหลายใบ QR Code รับเงิน และสมุดอวยพร

## สิ่งที่มีใน Starter นี้
- สมัครสมาชิก / เข้าสู่ระบบด้วย Supabase Auth
- Dashboard แสดงการ์ดของสมาชิก
- สร้าง แก้ไข เผยแพร่ ซ่อน และลบการ์ด
- เลือกธีม 6 แบบ
- อัปโหลดรูปบัณฑิตและ QR Code
- ลิงก์การ์ดสาธารณะผ่าน `?card=SLUG`
- ผู้เข้าชมส่งชื่อ คำอวยพร และจำนวนเงินที่ตั้งใจมอบได้
- เจ้าของการ์ดอ่านและลบคำอวยพรได้
- Supabase RLS และ Storage policies

## เริ่มใช้งานในเครื่อง
1. ติดตั้ง Node.js รุ่น LTS
2. แตกไฟล์ ZIP
3. เปิด Terminal ในโฟลเดอร์โปรเจกต์ แล้วรัน:
   ```bash
   npm install
   ```
4. สร้างโปรเจกต์ที่ https://supabase.com/
5. เปิด Supabase SQL Editor แล้วรันไฟล์ `supabase/schema.sql` ทั้งไฟล์
6. ไปที่ Project Settings > API แล้วคัดลอก Project URL และ anon/public key (หรือ publishable key)
7. คัดลอก `.env.example` เป็น `.env` และใส่ค่า:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY
   ```
8. รัน `npm run dev` เพื่อทดสอบ หรือ `npm run build` เพื่อสร้างไฟล์ production

## นำเข้า GitHub และ Lovable
- สร้าง repository ใหม่ใน GitHub และอัปโหลดไฟล์ทั้งหมดในโฟลเดอร์นี้
- เมื่อ Lovable มีเครดิต ให้เลือก Import/Connect project from GitHub แล้วเลือก repository นี้
- ก่อนนำเข้า ให้ตรวจว่า Lovable รองรับการนำเข้า repository ในบัญชีของคุณ และอย่าสร้าง repository ทับของเดิม
- ใช้ Supabase project เดียวกัน โดยตั้งค่า Environment Variables ในเครื่องมือ deploy ด้วย

## ข้อควรทราบก่อนเปิดใช้จริง
- QR Code เป็นภาพสำหรับให้ผู้ส่งสแกน ไม่ใช่ระบบรับชำระเงินอัตโนมัติ
- จำนวนเงินที่กรอกเป็นเพียงจำนวนที่ผู้ส่งตั้งใจมอบ ไม่ใช่หลักฐานว่าโอนสำเร็จ
- การแชร์ Facebook แบบแสดงภาพตัวอย่างเฉพาะการ์ด (Open Graph metadata) ยังต้องเพิ่ม server-side metadata หรือ edge function ก่อน production
- ควรเพิ่ม CAPTCHA/rate limiting และระบบรายงาน/ซ่อนข้อความก่อนเปิดให้สาธารณะใช้งานจริง
- ผู้ดูแลควรทดสอบ RLS ด้วยบัญชีผู้ใช้ 2 บัญชีและผู้เยี่ยมชมที่ไม่ได้ล็อกอิน
- อย่าใส่ Supabase Service Role Key ใน frontend หรือ commit ไฟล์ `.env` ขึ้น GitHub
  Update deployment
Redeploy after Supabase URL update
