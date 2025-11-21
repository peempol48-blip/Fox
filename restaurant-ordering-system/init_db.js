/**
 * Database Initialization Script
 * สร้างตารางและเพิ่มข้อมูลตัวอย่าง
 *
 * วิธีใช้: node init_db.js
 */

const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'restaurant.db');

// ลบ database เก่าถ้ามี และสร้างใหม่
const db = new Database(dbPath);

console.log('🚀 เริ่มสร้างฐานข้อมูล...');

// เปิดใช้งาน foreign keys
db.pragma('foreign_keys = ON');

// ==================== สร้างตาราง ====================

// ตาราง menus - เมนูอาหาร
db.exec(`
  CREATE TABLE IF NOT EXISTS menus (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    price REAL NOT NULL,
    category TEXT NOT NULL,
    image_url TEXT,
    description TEXT,
    is_available INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// ตาราง toppings - ท็อปปิ้ง/ของเพิ่ม
db.exec(`
  CREATE TABLE IF NOT EXISTS toppings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    price REAL NOT NULL,
    is_available INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// ตาราง orders - ออเดอร์
db.exec(`
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    table_no TEXT,
    customer_name TEXT,
    order_type TEXT NOT NULL CHECK(order_type IN ('eat_here', 'takeaway')),
    total_price REAL NOT NULL,
    status TEXT DEFAULT 'waiting' CHECK(status IN ('waiting', 'cooking', 'done', 'served')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// ตาราง order_items - รายการอาหารในออเดอร์
db.exec(`
  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    menu_id INTEGER NOT NULL,
    qty INTEGER NOT NULL DEFAULT 1,
    spicy_level INTEGER DEFAULT 0 CHECK(spicy_level BETWEEN 0 AND 5),
    note TEXT,
    unit_price REAL NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (menu_id) REFERENCES menus(id)
  )
`);

// ตาราง order_item_toppings - ท็อปปิ้งของแต่ละรายการ
db.exec(`
  CREATE TABLE IF NOT EXISTS order_item_toppings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_item_id INTEGER NOT NULL,
    topping_id INTEGER NOT NULL,
    price REAL NOT NULL,
    FOREIGN KEY (order_item_id) REFERENCES order_items(id) ON DELETE CASCADE,
    FOREIGN KEY (topping_id) REFERENCES toppings(id)
  )
`);

// ตาราง admins - ผู้ดูแลระบบ
db.exec(`
  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

console.log('✅ สร้างตารางเสร็จสิ้น');

// ==================== เพิ่มข้อมูลตัวอย่าง ====================

// เพิ่ม admin (password: admin123)
const insertAdmin = db.prepare(`
  INSERT OR IGNORE INTO admins (username, password) VALUES (?, ?)
`);
insertAdmin.run('admin', 'admin123');

console.log('✅ เพิ่ม admin เสร็จสิ้น (username: admin, password: admin123)');

// เพิ่มเมนูอาหาร
const insertMenu = db.prepare(`
  INSERT INTO menus (name, price, category, image_url, description) VALUES (?, ?, ?, ?, ?)
`);

const menus = [
  // ข้าว
  ['ข้าวผัดกระเพราหมูสับ', 50, 'rice', '/images/kaprao.jpg', 'ข้าวผัดกระเพราหมูสับ รสชาติจัดจ้าน'],
  ['ข้าวไข่เจียว', 40, 'rice', '/images/omelet.jpg', 'ข้าวไข่เจียวฟูนุ่ม'],
  ['ข้าวหมูแดง', 55, 'rice', '/images/moodaeng.jpg', 'ข้าวหมูแดงหอมกรุ่น'],
  ['ข้าวมันไก่', 50, 'rice', '/images/khaomangai.jpg', 'ข้าวมันไก่ต้มเนื้อนุ่ม'],
  ['ข้าวผัดปู', 80, 'rice', '/images/friedrice.jpg', 'ข้าวผัดปูเนื้อแน่น'],

  // ก๋วยเตี๋ยว
  ['ก๋วยเตี๋ยวเรือ', 50, 'noodle', '/images/boatnoodle.jpg', 'ก๋วยเตี๋ยวเรือน้ำข้น เข้มข้น'],
  ['ผัดไทย', 55, 'noodle', '/images/padthai.jpg', 'ผัดไทยกุ้งสด รสชาติดั้งเดิม'],
  ['ผัดซีอิ๊ว', 50, 'noodle', '/images/padseeew.jpg', 'ผัดซีอิ๊วหมู เส้นใหญ่นุ่ม'],
  ['บะหมี่แห้งหมูแดง', 50, 'noodle', '/images/bamee.jpg', 'บะหมี่แห้งหมูแดง น้ำซุปแยก'],

  // อาหารจานเดียว
  ['ต้มยำกุ้ง', 120, 'dish', '/images/tomyum.jpg', 'ต้มยำกุ้งน้ำข้น รสเผ็ดจี๊ด'],
  ['ผัดกะเพราทะเล', 90, 'dish', '/images/seafood.jpg', 'ผัดกะเพราทะเลรวมมิตร'],
  ['ไก่ทอดหาดใหญ่', 70, 'dish', '/images/friedchicken.jpg', 'ไก่ทอดหาดใหญ่ หนังกรอบ'],
];

menus.forEach(menu => {
  insertMenu.run(...menu);
});

console.log(`✅ เพิ่มเมนูอาหาร ${menus.length} รายการ`);

// เพิ่มท็อปปิ้ง
const insertTopping = db.prepare(`
  INSERT INTO toppings (name, price) VALUES (?, ?)
`);

const toppings = [
  ['ไข่ดาว', 10],
  ['ไข่เจียว', 15],
  ['ไข่ต้ม', 10],
  ['ข้าวเพิ่ม', 10],
  ['หมูสับเพิ่ม', 20],
  ['กุ้งเพิ่ม', 30],
  ['ผักเพิ่ม', 10],
  ['เส้นใหญ่', 0],
  ['เส้นเล็ก', 0],
  ['เส้นหมี่', 0],
];

toppings.forEach(topping => {
  insertTopping.run(...topping);
});

console.log(`✅ เพิ่มท็อปปิ้ง ${toppings.length} รายการ`);

// ==================== สรุป ====================

console.log('\n========================================');
console.log('🎉 สร้างฐานข้อมูลเสร็จสมบูรณ์!');
console.log('========================================');
console.log('📁 ไฟล์ฐานข้อมูล:', dbPath);
console.log('👤 Admin: username=admin, password=admin123');
console.log('🍜 เมนูอาหาร:', menus.length, 'รายการ');
console.log('🥚 ท็อปปิ้ง:', toppings.length, 'รายการ');
console.log('========================================\n');

db.close();
