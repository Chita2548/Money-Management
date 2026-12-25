# รายรับ-รายจ่ายส่วนบุคคล (Expense Tracker)

แอปบันทึกรายรับ-รายจ่ายส่วนบุคคล สร้างด้วย React + Vite + Tailwind CSS v4 + Recharts และ **Supabase**

## ฟีเจอร์หลัก
- บันทึกรายรับ/รายจ่ายอย่างรวดเร็ว พร้อม Segmented toggle และ Toast แจ้งเตือน
- จัดการ **Fix cost** (รายเดือน/รายสัปดาห์) เปิด/ปิดชั่วคราวได้
- จัดการหมวดหมู่ (เพิ่ม/แก้ไข/ลบ/ลากจัดลำดับ) พร้อมอัปเดตรายการเดิมอัตโนมัติเมื่อเปลี่ยนชื่อ
- กราฟแท่งรายรับ-รายจ่ายตามวัน และกราฟ Donut แยกสัดส่วนรายจ่ายตามหมวดหมู่
- ตัวกรองช่วงเวลาด่วน (เดือนนี้ / เดือนที่แล้ว / 7 วันล่าสุด / ทั้งหมด), ประเภท, หมวดหมู่, คำค้น
- Pagination และ Card view สำหรับมือถือ
- ธีม 4 แบบ (Pink / Minimal · Light / Dark)
- **Cloud Sync ด้วย Supabase** (ล็อกอินครั้งเดียวจำ Session ข้ามวัน/เดือนแม้ปิดเบราว์เซอร์) พร้อมโหมด Offline LocalStorage และปุ่มย้ายข้อมูลเดิมขึ้น Cloud
- ส่งออก/นำเข้า JSON และส่งออก CSV (เปิดใน Excel ได้ภาษาไทยปกติ)

## การรันในเครื่อง
```bash
npm install
cp .env.example .env.local   # ใส่ค่า VITE_SUPABASE_URL และ VITE_SUPABASE_PUBLISHABLE_KEY
npm run dev
npm run build
npm run lint
```

## การ Deploy บน Vercel
1. Push โฟลเดอร์ `expense-tracker` ขึ้น GitHub
2. Import โปรเจกต์เข้า Vercel (ตั้งค่า **Root Directory** เป็น `expense-tracker` หากเก็บในโฟลเดอร์ย่อย)
3. ตั้งค่า **Environment Variables** ใน Vercel:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
4. Build command: `npm run build` · Output directory: `dist`
5. หลังได้ URL ของ Vercel แล้ว นำไปเพิ่มใน Supabase Dashboard → **Authentication → URL Configuration** (`Site URL` และ `Redirect URLs`)
