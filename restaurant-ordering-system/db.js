/**
 * Database Connection Module
 * ใช้ better-sqlite3 สำหรับการเชื่อมต่อ SQLite
 */

const Database = require('better-sqlite3');
const path = require('path');

// สร้าง database connection
const dbPath = path.join(__dirname, 'restaurant.db');
const db = new Database(dbPath);

// เปิดใช้งาน foreign keys
db.pragma('foreign_keys = ON');

module.exports = db;
