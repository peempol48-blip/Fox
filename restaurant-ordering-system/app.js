/**
 * Restaurant Ordering System - Main Application
 * ระบบสั่งอาหารร้านอาหาร A la carte
 */

const express = require('express');
const session = require('express-session');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// ==================== Middleware ====================

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// Session
app.use(session({
  secret: 'restaurant-secret-key-2024',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// Cart middleware - ให้ cart อยู่ใน session
app.use((req, res, next) => {
  if (!req.session.cart) {
    req.session.cart = [];
  }
  res.locals.cartCount = req.session.cart.length;
  res.locals.session = req.session;
  next();
});

// ==================== Routes ====================

// Import routes
const customerRoutes = require('./routes/customer');
const adminRoutes = require('./routes/admin');
const apiRoutes = require('./routes/api');

// Use routes
app.use('/', customerRoutes);
app.use('/admin', adminRoutes);
app.use('/api', apiRoutes);

// ==================== Error Handlers ====================

// 404 handler
app.use((req, res, next) => {
  res.status(404).render('error', {
    title: 'ไม่พบหน้าที่ต้องการ',
    message: 'หน้าที่คุณต้องการไม่มีอยู่ในระบบ',
    error: { status: 404 }
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).render('error', {
    title: 'เกิดข้อผิดพลาด',
    message: err.message || 'เกิดข้อผิดพลาดบางอย่าง',
    error: process.env.NODE_ENV === 'development' ? err : {}
  });
});

// ==================== Start Server ====================

app.listen(PORT, () => {
  console.log(`
  ========================================
  🍜 Restaurant Ordering System
  ========================================
  🌐 Server running at: http://localhost:${PORT}
  📱 Customer Menu: http://localhost:${PORT}/
  🔧 Admin Panel: http://localhost:${PORT}/admin
  ========================================
  `);
});

module.exports = app;
