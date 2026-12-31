const fs = require('node:fs/promises');
const path = require('node:path');
const mysql = require('mysql2/promise');
const env = require('../src/config/env');

// Tạo database và các bảng nếu chưa có. Chạy lại nhiều lần không mất dữ liệu.
async function initDatabase() {
  const { database, ...server } = env.db;
  const connection = await mysql.createConnection({ ...server, multipleStatements: true });
  try {
    await connection.query('CREATE DATABASE IF NOT EXISTS ?? CHARACTER SET utf8mb4', [database]);
    await connection.query('USE ??', [database]);
    await connection.query(await fs.readFile(path.join(__dirname, 'schema.sql'), 'utf8'));
  } finally {
    await connection.end();
  }
}

if (require.main === module) {
  initDatabase()
    .then(() => console.log(`Đã khởi tạo database "${env.db.database}"`))
    .catch((error) => {
      console.error('Không khởi tạo được database:', error.message || error.code);
      process.exitCode = 1;
    });
}

module.exports = initDatabase;
