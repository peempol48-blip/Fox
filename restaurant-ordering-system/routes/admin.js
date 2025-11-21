/**
 * Admin Routes
 * เส้นทางสำหรับผู้ดูแลระบบ
 */

const express = require('express');
const router = express.Router();
const db = require('../db');

// ==================== Middleware - ตรวจสอบ login ====================
const requireAuth = (req, res, next) => {
  if (req.session.isAdmin) {
    return next();
  }
  res.redirect('/admin/login');
};

// ==================== Login ====================
router.get('/login', (req, res) => {
  if (req.session.isAdmin) {
    return res.redirect('/admin');
  }
  res.render('admin/login', {
    title: 'Admin Login',
    error: null
  });
});

router.post('/login', (req, res) => {
  const { username, password } = req.body;

  const admin = db.prepare('SELECT * FROM admins WHERE username = ? AND password = ?').get(username, password);

  if (admin) {
    req.session.isAdmin = true;
    req.session.adminUsername = admin.username;
    res.redirect('/admin');
  } else {
    res.render('admin/login', {
      title: 'Admin Login',
      error: 'Username หรือ Password ไม่ถูกต้อง'
    });
  }
});

router.get('/logout', (req, res) => {
  req.session.isAdmin = false;
  req.session.adminUsername = null;
  res.redirect('/admin/login');
});

// ==================== Dashboard ====================
router.get('/', requireAuth, (req, res) => {
  // สถิติวันนี้
  const today = new Date().toISOString().split('T')[0];

  const todayStats = db.prepare(`
    SELECT
      COUNT(*) as total_orders,
      COALESCE(SUM(total_price), 0) as total_revenue
    FROM orders
    WHERE date(created_at) = date(?)
  `).get(today);

  const pendingOrders = db.prepare(`
    SELECT COUNT(*) as count FROM orders WHERE status IN ('waiting', 'cooking')
  `).get();

  const recentOrders = db.prepare(`
    SELECT * FROM orders ORDER BY created_at DESC LIMIT 5
  `).all();

  res.render('admin/dashboard', {
    title: 'Admin Dashboard',
    todayStats,
    pendingOrders: pendingOrders.count,
    recentOrders,
    adminUsername: req.session.adminUsername
  });
});

// ==================== Orders Management ====================
router.get('/orders', requireAuth, (req, res) => {
  const status = req.query.status || 'all';

  let orders;
  if (status === 'all') {
    orders = db.prepare(`
      SELECT * FROM orders ORDER BY
        CASE status
          WHEN 'waiting' THEN 1
          WHEN 'cooking' THEN 2
          WHEN 'done' THEN 3
          WHEN 'served' THEN 4
        END,
        created_at DESC
    `).all();
  } else {
    orders = db.prepare(`
      SELECT * FROM orders WHERE status = ? ORDER BY created_at DESC
    `).all(status);
  }

  // ดึงรายละเอียดแต่ละ order
  orders.forEach(order => {
    order.items = db.prepare(`
      SELECT oi.*, m.name as menu_name
      FROM order_items oi
      JOIN menus m ON oi.menu_id = m.id
      WHERE oi.order_id = ?
    `).all(order.id);

    order.items.forEach(item => {
      item.toppings = db.prepare(`
        SELECT t.name
        FROM order_item_toppings oit
        JOIN toppings t ON oit.topping_id = t.id
        WHERE oit.order_item_id = ?
      `).all(item.id);
    });
  });

  res.render('admin/orders', {
    title: 'จัดการออเดอร์',
    orders,
    currentStatus: status,
    adminUsername: req.session.adminUsername
  });
});

router.post('/orders/:id/status', requireAuth, (req, res) => {
  const orderId = req.params.id;
  const { status } = req.body;

  const validStatuses = ['waiting', 'cooking', 'done', 'served'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: 'สถานะไม่ถูกต้อง' });
  }

  try {
    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, orderId);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาด' });
  }
});

// ==================== Menu Management ====================
router.get('/menus', requireAuth, (req, res) => {
  const menus = db.prepare('SELECT * FROM menus ORDER BY category, name').all();

  res.render('admin/menus', {
    title: 'จัดการเมนู',
    menus,
    adminUsername: req.session.adminUsername
  });
});

router.get('/menus/add', requireAuth, (req, res) => {
  res.render('admin/menu-form', {
    title: 'เพิ่มเมนูใหม่',
    menu: null,
    adminUsername: req.session.adminUsername
  });
});

router.post('/menus/add', requireAuth, (req, res) => {
  const { name, price, category, image_url, description, is_available } = req.body;

  try {
    db.prepare(`
      INSERT INTO menus (name, price, category, image_url, description, is_available)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(name, price, category, image_url || null, description || null, is_available ? 1 : 0);

    res.redirect('/admin/menus');
  } catch (error) {
    res.status(500).render('error', {
      title: 'Error',
      message: 'ไม่สามารถเพิ่มเมนูได้',
      error
    });
  }
});

router.get('/menus/edit/:id', requireAuth, (req, res) => {
  const menu = db.prepare('SELECT * FROM menus WHERE id = ?').get(req.params.id);

  if (!menu) {
    return res.status(404).render('error', {
      title: 'ไม่พบเมนู',
      message: 'ไม่พบเมนูที่ต้องการแก้ไข',
      error: { status: 404 }
    });
  }

  res.render('admin/menu-form', {
    title: 'แก้ไขเมนู',
    menu,
    adminUsername: req.session.adminUsername
  });
});

router.post('/menus/edit/:id', requireAuth, (req, res) => {
  const { name, price, category, image_url, description, is_available } = req.body;

  try {
    db.prepare(`
      UPDATE menus
      SET name = ?, price = ?, category = ?, image_url = ?, description = ?, is_available = ?
      WHERE id = ?
    `).run(name, price, category, image_url || null, description || null, is_available ? 1 : 0, req.params.id);

    res.redirect('/admin/menus');
  } catch (error) {
    res.status(500).render('error', {
      title: 'Error',
      message: 'ไม่สามารถแก้ไขเมนูได้',
      error
    });
  }
});

router.post('/menus/delete/:id', requireAuth, (req, res) => {
  try {
    db.prepare('DELETE FROM menus WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: 'ไม่สามารถลบเมนูได้' });
  }
});

router.post('/menus/toggle/:id', requireAuth, (req, res) => {
  try {
    const menu = db.prepare('SELECT is_available FROM menus WHERE id = ?').get(req.params.id);
    const newStatus = menu.is_available ? 0 : 1;
    db.prepare('UPDATE menus SET is_available = ? WHERE id = ?').run(newStatus, req.params.id);
    res.json({ success: true, is_available: newStatus });
  } catch (error) {
    res.status(500).json({ success: false });
  }
});

// ==================== Toppings Management ====================
router.get('/toppings', requireAuth, (req, res) => {
  const toppings = db.prepare('SELECT * FROM toppings ORDER BY name').all();

  res.render('admin/toppings', {
    title: 'จัดการท็อปปิ้ง',
    toppings,
    adminUsername: req.session.adminUsername
  });
});

router.get('/toppings/add', requireAuth, (req, res) => {
  res.render('admin/topping-form', {
    title: 'เพิ่มท็อปปิ้งใหม่',
    topping: null,
    adminUsername: req.session.adminUsername
  });
});

router.post('/toppings/add', requireAuth, (req, res) => {
  const { name, price, is_available } = req.body;

  try {
    db.prepare(`
      INSERT INTO toppings (name, price, is_available) VALUES (?, ?, ?)
    `).run(name, price, is_available ? 1 : 0);

    res.redirect('/admin/toppings');
  } catch (error) {
    res.status(500).render('error', {
      title: 'Error',
      message: 'ไม่สามารถเพิ่มท็อปปิ้งได้',
      error
    });
  }
});

router.get('/toppings/edit/:id', requireAuth, (req, res) => {
  const topping = db.prepare('SELECT * FROM toppings WHERE id = ?').get(req.params.id);

  if (!topping) {
    return res.status(404).render('error', {
      title: 'ไม่พบท็อปปิ้ง',
      message: 'ไม่พบท็อปปิ้งที่ต้องการแก้ไข',
      error: { status: 404 }
    });
  }

  res.render('admin/topping-form', {
    title: 'แก้ไขท็อปปิ้ง',
    topping,
    adminUsername: req.session.adminUsername
  });
});

router.post('/toppings/edit/:id', requireAuth, (req, res) => {
  const { name, price, is_available } = req.body;

  try {
    db.prepare(`
      UPDATE toppings SET name = ?, price = ?, is_available = ? WHERE id = ?
    `).run(name, price, is_available ? 1 : 0, req.params.id);

    res.redirect('/admin/toppings');
  } catch (error) {
    res.status(500).render('error', {
      title: 'Error',
      message: 'ไม่สามารถแก้ไขท็อปปิ้งได้',
      error
    });
  }
});

router.post('/toppings/delete/:id', requireAuth, (req, res) => {
  try {
    db.prepare('DELETE FROM toppings WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: 'ไม่สามารถลบท็อปปิ้งได้' });
  }
});

// ==================== Reports ====================
router.get('/report', requireAuth, (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  const startDate = req.query.start || today;
  const endDate = req.query.end || today;

  // ยอดขายรวม
  const totalSales = db.prepare(`
    SELECT
      COUNT(*) as total_orders,
      COALESCE(SUM(total_price), 0) as total_revenue
    FROM orders
    WHERE date(created_at) BETWEEN date(?) AND date(?)
      AND status != 'waiting'
  `).get(startDate, endDate);

  // ยอดขายรายวัน
  const dailySales = db.prepare(`
    SELECT
      date(created_at) as date,
      COUNT(*) as orders,
      SUM(total_price) as revenue
    FROM orders
    WHERE date(created_at) BETWEEN date(?) AND date(?)
      AND status != 'waiting'
    GROUP BY date(created_at)
    ORDER BY date DESC
  `).all(startDate, endDate);

  // เมนูขายดี Top 5
  const topMenus = db.prepare(`
    SELECT
      m.name,
      SUM(oi.qty) as total_qty,
      SUM(oi.qty * oi.unit_price) as total_revenue
    FROM order_items oi
    JOIN menus m ON oi.menu_id = m.id
    JOIN orders o ON oi.order_id = o.id
    WHERE date(o.created_at) BETWEEN date(?) AND date(?)
      AND o.status != 'waiting'
    GROUP BY m.id
    ORDER BY total_qty DESC
    LIMIT 5
  `).all(startDate, endDate);

  // ยอดตามประเภทออเดอร์
  const orderTypeStats = db.prepare(`
    SELECT
      order_type,
      COUNT(*) as count,
      SUM(total_price) as revenue
    FROM orders
    WHERE date(created_at) BETWEEN date(?) AND date(?)
      AND status != 'waiting'
    GROUP BY order_type
  `).all(startDate, endDate);

  res.render('admin/report', {
    title: 'รายงานยอดขาย',
    totalSales,
    dailySales,
    topMenus,
    orderTypeStats,
    startDate,
    endDate,
    adminUsername: req.session.adminUsername
  });
});

// Export CSV
router.get('/report/export', requireAuth, (req, res) => {
  const startDate = req.query.start || new Date().toISOString().split('T')[0];
  const endDate = req.query.end || new Date().toISOString().split('T')[0];

  const orders = db.prepare(`
    SELECT
      o.id,
      o.table_no,
      o.customer_name,
      o.order_type,
      o.total_price,
      o.status,
      o.created_at
    FROM orders o
    WHERE date(o.created_at) BETWEEN date(?) AND date(?)
    ORDER BY o.created_at DESC
  `).all(startDate, endDate);

  // สร้าง CSV
  let csv = 'Order ID,Table No,Customer Name,Order Type,Total Price,Status,Created At\n';
  orders.forEach(order => {
    csv += `${order.id},${order.table_no || ''},${order.customer_name || ''},${order.order_type},${order.total_price},${order.status},${order.created_at}\n`;
  });

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename=report_${startDate}_${endDate}.csv`);
  res.send(csv);
});

module.exports = router;
