# 🍜 ระบบสั่งอาหาร A la Carte (Restaurant Ordering System)

ระบบสั่งอาหารออนไลน์สำหรับร้านอาหาร สามารถใช้งานได้ทั้งฝั่งลูกค้าและพนักงาน/ผู้ดูแลระบบ

## 📋 Features

### ฝั่งลูกค้า (Customer)
- ✅ ดูเมนูอาหารทั้งหมด พร้อมรูปภาพและราคา
- ✅ กรองเมนูตามหมวดหมู่ (ข้าว, ก๋วยเตี๋ยว, อาหารจานเดียว)
- ✅ เลือกเมนู + จำนวน + ระดับความเผ็ด (0-5)
- ✅ เพิ่มท็อปปิ้ง (ไข่ดาว, ไข่เจียว, ข้าวเพิ่ม ฯลฯ)
- ✅ ใส่หมายเหตุ เช่น "ไม่ใส่ผัก", "ไม่ใส่กระเทียม"
- ✅ ระบบตะกร้าสินค้า (Cart)
- ✅ เลือกทานที่ร้าน / กลับบ้าน
- ✅ ยืนยันออเดอร์
- ✅ ติดตามสถานะอาหาร (รอ → กำลังทำ → เสร็จ → เสิร์ฟแล้ว)
- ✅ QR Code สำหรับแต่ละโต๊ะ

### ฝั่ง Admin (ร้านค้า/พนักงาน)
- ✅ Dashboard แสดงสถิติยอดขายวันนี้
- ✅ จัดการออเดอร์ - ดูรายการ, เปลี่ยนสถานะ
- ✅ Auto-refresh ออเดอร์ทุก 5 วินาที
- ✅ CRUD เมนูอาหาร
- ✅ เปิด/ปิดการขายเมนู
- ✅ CRUD ท็อปปิ้ง
- ✅ รายงานยอดขาย (รายวัน, เมนูขายดี Top 5)
- ✅ Export รายงานเป็น CSV
- ✅ ระบบ Login Admin

## 🛠 Tech Stack

| Category | Technology |
|----------|------------|
| Backend | Node.js + Express.js |
| Database | SQLite3 (better-sqlite3) |
| Template | EJS |
| Frontend | HTML + CSS + Vanilla JS |
| UI Framework | Bootstrap 5 |
| QR Code | qrcode |

## 📁 โครงสร้างโฟลเดอร์

```
restaurant-ordering-system/
├── app.js                 # Express server หลัก
├── db.js                  # Database connection
├── init_db.js            # สร้างตาราง + seed ข้อมูล
├── package.json
├── restaurant.db         # SQLite database file (สร้างหลัง init)
├── routes/
│   ├── customer.js       # Routes ฝั่งลูกค้า
│   ├── admin.js          # Routes ฝั่ง Admin
│   └── api.js            # API Routes
├── views/
│   ├── layouts/
│   │   └── main.ejs
│   ├── partials/
│   │   ├── header.ejs
│   │   ├── footer.ejs
│   │   └── admin-header.ejs
│   ├── customer/
│   │   ├── menu.ejs      # หน้าเมนู
│   │   ├── order.ejs     # หน้าสั่งอาหาร
│   │   ├── cart.ejs      # หน้าตะกร้า
│   │   ├── confirm.ejs   # หน้ายืนยัน
│   │   ├── track.ejs     # หน้าติดตามสถานะ
│   │   └── qrcode.ejs    # หน้า QR Code
│   ├── admin/
│   │   ├── login.ejs
│   │   ├── dashboard.ejs
│   │   ├── orders.ejs
│   │   ├── menus.ejs
│   │   ├── menu-form.ejs
│   │   ├── toppings.ejs
│   │   ├── topping-form.ejs
│   │   └── report.ejs
│   └── error.ejs
└── public/
    ├── css/
    │   └── style.css
    ├── js/
    │   └── main.js
    └── images/
        └── placeholder.jpg
```

## 🚀 วิธีติดตั้งและใช้งาน

### ขั้นตอนที่ 1: ติดตั้ง Dependencies

```bash
# เข้าไปในโฟลเดอร์โปรเจค
cd restaurant-ordering-system

# ติดตั้ง dependencies
npm install
```

### ขั้นตอนที่ 2: สร้างฐานข้อมูล

```bash
# รันคำสั่งสร้างตารางและ seed ข้อมูลตัวอย่าง
npm run init-db
```

### ขั้นตอนที่ 3: เริ่มต้นใช้งาน

```bash
# รัน server
npm start

# หรือใช้ nodemon สำหรับ development
npm run dev
```

### ขั้นตอนที่ 4: เปิดใช้งาน

- **หน้าเมนูลูกค้า:** http://localhost:3000
- **หน้า Admin:** http://localhost:3000/admin
  - Username: `admin`
  - Password: `admin123`

## 📱 Routes ทั้งหมด

### Customer Routes
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/` | หน้าเมนูทั้งหมด |
| GET | `/?category=rice` | กรองตามหมวดหมู่ |
| GET | `/?table=A1` | ระบุเลขโต๊ะ |
| GET | `/order/:id` | หน้าสั่งอาหาร |
| POST | `/order/add` | เพิ่มลงตะกร้า |
| GET | `/cart` | หน้าตะกร้า |
| POST | `/cart/remove` | ลบรายการจากตะกร้า |
| POST | `/cart/clear` | ล้างตะกร้า |
| GET | `/confirm` | หน้ายืนยัน |
| POST | `/confirm/submit` | ส่งออเดอร์ |
| GET | `/track/:id` | ติดตามสถานะ |
| GET | `/qr/:tableNo` | QR Code |

### Admin Routes
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/admin/login` | หน้า Login |
| POST | `/admin/login` | ส่ง Login |
| GET | `/admin/logout` | Logout |
| GET | `/admin` | Dashboard |
| GET | `/admin/orders` | จัดการออเดอร์ |
| POST | `/admin/orders/:id/status` | เปลี่ยนสถานะ |
| GET | `/admin/menus` | จัดการเมนู |
| GET | `/admin/menus/add` | เพิ่มเมนู |
| POST | `/admin/menus/add` | บันทึกเมนูใหม่ |
| GET | `/admin/menus/edit/:id` | แก้ไขเมนู |
| POST | `/admin/menus/edit/:id` | บันทึกการแก้ไข |
| POST | `/admin/menus/delete/:id` | ลบเมนู |
| POST | `/admin/menus/toggle/:id` | เปิด/ปิดขาย |
| GET | `/admin/toppings` | จัดการท็อปปิ้ง |
| GET | `/admin/report` | รายงานยอดขาย |
| GET | `/admin/report/export` | Export CSV |

### API Routes
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/orders/:id/status` | ดึงสถานะออเดอร์ |
| GET | `/api/orders` | ดึงออเดอร์ทั้งหมด |
| GET | `/api/menus` | ดึงเมนูทั้งหมด |
| GET | `/api/toppings` | ดึงท็อปปิ้ง |
| GET | `/api/cart` | ดึงข้อมูลตะกร้า |

## 🗄️ Database Schema

### menus
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER | Primary Key |
| name | TEXT | ชื่อเมนู |
| price | REAL | ราคา |
| category | TEXT | หมวดหมู่ (rice/noodle/dish) |
| image_url | TEXT | URL รูปภาพ |
| description | TEXT | รายละเอียด |
| is_available | INTEGER | สถานะการขาย (0/1) |

### toppings
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER | Primary Key |
| name | TEXT | ชื่อท็อปปิ้ง |
| price | REAL | ราคาเพิ่ม |
| is_available | INTEGER | สถานะ (0/1) |

### orders
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER | Primary Key |
| table_no | TEXT | เลขโต๊ะ |
| customer_name | TEXT | ชื่อลูกค้า |
| order_type | TEXT | eat_here / takeaway |
| total_price | REAL | ราคารวม |
| status | TEXT | waiting/cooking/done/served |
| created_at | DATETIME | เวลาสั่ง |

### order_items
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER | Primary Key |
| order_id | INTEGER | FK → orders.id |
| menu_id | INTEGER | FK → menus.id |
| qty | INTEGER | จำนวน |
| spicy_level | INTEGER | ระดับความเผ็ด (0-5) |
| note | TEXT | หมายเหตุ |
| unit_price | REAL | ราคาต่อชิ้น |

### order_item_toppings
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER | Primary Key |
| order_item_id | INTEGER | FK → order_items.id |
| topping_id | INTEGER | FK → toppings.id |
| price | REAL | ราคา |

## ⚠️ Common Errors & Solutions

### Error: Cannot find module 'better-sqlite3'
```bash
npm install better-sqlite3
```

### Error: SQLITE_CANTOPEN
```bash
# ตรวจสอบว่ารัน init_db.js แล้ว
npm run init-db
```

### Port 3000 is already in use
```bash
# เปลี่ยน port ใน app.js หรือใช้ environment variable
PORT=3001 npm start
```

### Error ติดตั้ง better-sqlite3 บน Windows
```bash
# ติดตั้ง Windows Build Tools
npm install --global windows-build-tools

# แล้วลองติดตั้งใหม่
npm install better-sqlite3
```

## 📝 การเพิ่มรูปภาพเมนู

1. วางไฟล์รูปภาพในโฟลเดอร์ `public/images/`
2. ใน Admin → จัดการเมนู → แก้ไข
3. ใส่ URL รูปภาพ เช่น `/images/menu-name.jpg`

หรือใช้ URL รูปภาพจากภายนอกได้เลย

## 🔐 Security Features

- ✅ Input Validation ทุก endpoint
- ✅ Prepared Statements (ป้องกัน SQL Injection)
- ✅ XSS Protection ด้วย EJS (`<%= %>`)
- ✅ Session-based Authentication สำหรับ Admin
- ✅ CSRF Protection ผ่าน same-origin policy

## 📄 License

MIT License

---

**พัฒนาโดย:** Restaurant Ordering System Team
**Version:** 1.0.0
