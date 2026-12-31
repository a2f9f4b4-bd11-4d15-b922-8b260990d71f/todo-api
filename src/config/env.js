const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '../../.env'), quiet: true });

const jwtSecret = process.env.JWT_SECRET ?? '';
if (jwtSecret.length < 32) {
  throw new Error('JWT_SECRET phải có ít nhất 32 ký tự. Xem hướng dẫn trong .env.example');
}

const dbHost = process.env.DB_HOST || '127.0.0.1';
const isLocalDb = ['127.0.0.1', 'localhost', '::1'].includes(dbHost);

module.exports = {
  port: Number(process.env.PORT) || 3000,
  db: {
    host: dbHost,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'todo_api',
    // MySQL 8 cần khóa công khai để xác thực khi không dùng TLS. Chỉ an toàn khi
    // MySQL chạy trên cùng máy; với máy chủ từ xa hãy đặt DB_SSL=true.
    allowPublicKeyRetrieval: isLocalDb,
    ...(process.env.DB_SSL === 'true' ? { ssl: {} } : {}),
  },
  jwt: {
    secret: jwtSecret,
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  },
};
