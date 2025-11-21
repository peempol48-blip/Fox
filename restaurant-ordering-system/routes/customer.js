/**
 * Customer Routes
 * เส้นทางสำหรับลูกค้า
 */

const express = require('express');
const router = express.Router();
const db = require('../db');
const QRCode = require('qrcode');

// ==================== หน้าหลัก - แสดงเมนูทั้งหมด ====================
router.get('/', (req, res) => {
  const category = req.query.category || 'all';
  const tableNo = req.query.table || '';

  // บันทึกเลขโต๊ะใน session
  if (tableNo) {
    req.session.tableNo = tableNo;
  }

  let menus;
  if (category === 'all') {
    menus = db.prepare('SELECT * FROM menus WHERE is_available = 1 ORDER BY category, name').all();
  } else {
    menus = db.prepare('SELECT * FROM menus WHERE is_available = 1 AND category = ? ORDER BY name').all(category);
  }

  // ดึงหมวดหมู่ทั้งหมด
  const categories = db.prepare('SELECT DISTINCT category FROM menus WHERE is_available = 1').all();

  res.render('customer/menu', {
    title: 'เมนูอาหาร',
    menus,
    categories,
    currentCategory: category,
    tableNo: req.session.tableNo || ''
  });
});

// ==================== หน้าสั่งอาหาร ====================
router.get('/order/:id', (req, res) => {
  const menuId = req.params.id;
  const menu = db.prepare('SELECT * FROM menus WHERE id = ? AND is_available = 1').get(menuId);

  if (!menu) {
    return res.status(404).render('error', {
      title: 'ไม่พบเมนู',
      message: 'เมนูที่คุณเลือกไม่พบในระบบ',
      error: { status: 404 }
    });
  }

  const toppings = db.prepare('SELECT * FROM toppings WHERE is_available = 1').all();

  res.render('customer/order', {
    title: `สั่ง ${menu.name}`,
    menu,
    toppings,
    tableNo: req.session.tableNo || ''
  });
});

// ==================== เพิ่มรายการลงตะกร้า ====================
router.post('/order/add', (req, res) => {
  const { menuId, qty, spicyLevel, note, toppings } = req.body;

  // Validate
  if (!menuId || !qty || qty < 1) {
    return res.status(400).json({ success: false, message: 'ข้อมูลไม่ครบถ้วน' });
  }

  const menu = db.prepare('SELECT * FROM menus WHERE id = ? AND is_available = 1').get(menuId);
  if (!menu) {
    return res.status(404).json({ success: false, message: 'ไม่พบเมนูที่เลือก' });
  }

  // ดึงข้อมูล toppings
  let selectedToppings = [];
  let toppingTotal = 0;

  if (toppings && toppings.length > 0) {
    const toppingIds = Array.isArray(toppings) ? toppings : [toppings];
    const placeholders = toppingIds.map(() => '?').join(',');
    selectedToppings = db.prepare(`SELECT * FROM toppings WHERE id IN (${placeholders})`).all(...toppingIds);
    toppingTotal = selectedToppings.reduce((sum, t) => sum + t.price, 0);
  }

  // สร้างรายการใน cart
  const cartItem = {
    id: Date.now(), // unique id for cart item
    menuId: menu.id,
    menuName: menu.name,
    menuImage: menu.image_url,
    menuPrice: menu.price,
    qty: parseInt(qty),
    spicyLevel: parseInt(spicyLevel) || 0,
    note: note || '',
    toppings: selectedToppings,
    toppingTotal,
    itemTotal: (menu.price * parseInt(qty)) + (toppingTotal * parseInt(qty))
  };

  // เพิ่มลง session cart
  if (!req.session.cart) {
    req.session.cart = [];
  }
  req.session.cart.push(cartItem);

  res.json({
    success: true,
    message: 'เพิ่มลงตะกร้าเรียบร้อย',
    cartCount: req.session.cart.length
  });
});

// ==================== หน้าตะกร้าสินค้า ====================
router.get('/cart', (req, res) => {
  const cart = req.session.cart || [];
  const total = cart.reduce((sum, item) => sum + item.itemTotal, 0);

  res.render('customer/cart', {
    title: 'ตะกร้าสินค้า',
    cart,
    total,
    tableNo: req.session.tableNo || ''
  });
});

// ==================== ลบรายการจากตะกร้า ====================
router.post('/cart/remove', (req, res) => {
  const { itemId } = req.body;

  if (req.session.cart) {
    req.session.cart = req.session.cart.filter(item => item.id !== parseInt(itemId));
  }

  res.json({
    success: true,
    cartCount: req.session.cart ? req.session.cart.length : 0
  });
});

// ==================== ล้างตะกร้า ====================
router.post('/cart/clear', (req, res) => {
  req.session.cart = [];
  res.json({ success: true });
});

// ==================== หน้ายืนยันออเดอร์ ====================
router.get('/confirm', (req, res) => {
  const cart = req.session.cart || [];

  if (cart.length === 0) {
    return res.redirect('/');
  }

  const total = cart.reduce((sum, item) => sum + item.itemTotal, 0);

  res.render('customer/confirm', {
    title: 'ยืนยันการสั่งซื้อ',
    cart,
    total,
    tableNo: req.session.tableNo || ''
  });
});

// ==================== ส่งออเดอร์ ====================
router.post('/confirm/submit', (req, res) => {
  const { customerName, tableNo, orderType } = req.body;
  const cart = req.session.cart || [];

  if (cart.length === 0) {
    return res.status(400).json({ success: false, message: 'ตะกร้าว่างเปล่า' });
  }

  // Validate
  if (!orderType || !['eat_here', 'takeaway'].includes(orderType)) {
    return res.status(400).json({ success: false, message: 'กรุณาเลือกประเภทการรับอาหาร' });
  }

  const total = cart.reduce((sum, item) => sum + item.itemTotal, 0);

  try {
    // เริ่ม transaction
    const insertOrder = db.prepare(`
      INSERT INTO orders (table_no, customer_name, order_type, total_price, status)
      VALUES (?, ?, ?, ?, 'waiting')
    `);

    const insertOrderItem = db.prepare(`
      INSERT INTO order_items (order_id, menu_id, qty, spicy_level, note, unit_price)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const insertItemTopping = db.prepare(`
      INSERT INTO order_item_toppings (order_item_id, topping_id, price)
      VALUES (?, ?, ?)
    `);

    const transaction = db.transaction(() => {
      // สร้าง order
      const orderResult = insertOrder.run(
        tableNo || null,
        customerName || null,
        orderType,
        total
      );
      const orderId = orderResult.lastInsertRowid;

      // เพิ่ม order items
      cart.forEach(item => {
        const itemResult = insertOrderItem.run(
          orderId,
          item.menuId,
          item.qty,
          item.spicyLevel,
          item.note,
          item.menuPrice
        );
        const orderItemId = itemResult.lastInsertRowid;

        // เพิ่ม toppings
        item.toppings.forEach(topping => {
          insertItemTopping.run(orderItemId, topping.id, topping.price);
        });
      });

      return orderId;
    });

    const orderId = transaction();

    // ล้างตะกร้า
    req.session.cart = [];
    req.session.lastOrderId = orderId;

    res.json({
      success: true,
      orderId,
      message: 'สั่งอาหารสำเร็จ'
    });

  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาดในการสั่งอาหาร' });
  }
});

// ==================== หน้าติดตามสถานะ ====================
router.get('/track/:id', (req, res) => {
  const orderId = req.params.id;

  const order = db.prepare(`
    SELECT * FROM orders WHERE id = ?
  `).get(orderId);

  if (!order) {
    return res.status(404).render('error', {
      title: 'ไม่พบออเดอร์',
      message: 'ไม่พบออเดอร์ที่ต้องการติดตาม',
      error: { status: 404 }
    });
  }

  // ดึงรายการอาหาร
  const items = db.prepare(`
    SELECT oi.*, m.name as menu_name, m.image_url
    FROM order_items oi
    JOIN menus m ON oi.menu_id = m.id
    WHERE oi.order_id = ?
  `).all(orderId);

  // ดึง toppings ของแต่ละ item
  items.forEach(item => {
    item.toppings = db.prepare(`
      SELECT oit.*, t.name as topping_name
      FROM order_item_toppings oit
      JOIN toppings t ON oit.topping_id = t.id
      WHERE oit.order_item_id = ?
    `).all(item.id);
  });

  res.render('customer/track', {
    title: `ติดตามออเดอร์ #${orderId}`,
    order,
    items
  });
});

// ==================== QR Code สำหรับโต๊ะ ====================
router.get('/qr/:tableNo', async (req, res) => {
  const tableNo = req.params.tableNo;
  const url = `${req.protocol}://${req.get('host')}/?table=${tableNo}`;

  try {
    const qrCode = await QRCode.toDataURL(url);
    res.render('customer/qrcode', {
      title: `QR Code โต๊ะ ${tableNo}`,
      tableNo,
      qrCode,
      url
    });
  } catch (error) {
    res.status(500).render('error', {
      title: 'Error',
      message: 'ไม่สามารถสร้าง QR Code ได้',
      error
    });
  }
});

module.exports = router;
