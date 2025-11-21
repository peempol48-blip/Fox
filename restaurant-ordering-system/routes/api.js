/**
 * API Routes
 * สำหรับการเรียก AJAX
 */

const express = require('express');
const router = express.Router();
const db = require('../db');

// ==================== ดึงสถานะออเดอร์ ====================
router.get('/orders/:id/status', (req, res) => {
  const order = db.prepare('SELECT id, status, updated_at FROM orders WHERE id = ?').get(req.params.id);

  if (!order) {
    return res.status(404).json({ success: false, message: 'ไม่พบออเดอร์' });
  }

  res.json({
    success: true,
    order
  });
});

// ==================== ดึงออเดอร์ทั้งหมด (สำหรับ admin refresh) ====================
router.get('/orders', (req, res) => {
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
      LIMIT 50
    `).all();
  } else {
    orders = db.prepare(`
      SELECT * FROM orders WHERE status = ? ORDER BY created_at DESC LIMIT 50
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

  res.json({ success: true, orders });
});

// ==================== ดึงจำนวนออเดอร์ที่รอ ====================
router.get('/orders/pending/count', (req, res) => {
  const count = db.prepare(`
    SELECT COUNT(*) as count FROM orders WHERE status IN ('waiting', 'cooking')
  `).get();

  res.json({ success: true, count: count.count });
});

// ==================== ดึงเมนูทั้งหมด ====================
router.get('/menus', (req, res) => {
  const category = req.query.category;

  let menus;
  if (category && category !== 'all') {
    menus = db.prepare('SELECT * FROM menus WHERE is_available = 1 AND category = ?').all(category);
  } else {
    menus = db.prepare('SELECT * FROM menus WHERE is_available = 1').all();
  }

  res.json({ success: true, menus });
});

// ==================== ดึงท็อปปิ้ง ====================
router.get('/toppings', (req, res) => {
  const toppings = db.prepare('SELECT * FROM toppings WHERE is_available = 1').all();
  res.json({ success: true, toppings });
});

// ==================== ดึงข้อมูล cart ====================
router.get('/cart', (req, res) => {
  const cart = req.session.cart || [];
  const total = cart.reduce((sum, item) => sum + item.itemTotal, 0);

  res.json({
    success: true,
    cart,
    total,
    count: cart.length
  });
});

module.exports = router;
