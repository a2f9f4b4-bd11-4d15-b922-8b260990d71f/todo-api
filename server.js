const env = require('./src/config/env');
const pool = require('./src/config/db');
const app = require('./src/app');

async function start() {
  // Báo lỗi ngay nếu chưa kết nối được hoặc chưa chạy npm run db:init
  await pool.query('SELECT 1 FROM users LIMIT 1');
  app.listen(env.port, (error) => {
    if (error) throw error;
    console.log(`API đang chạy tại http://localhost:${env.port}`);
  });
}

start().catch((error) => {
  console.error('Không khởi động được server:', error.message || error.code);
  console.error('Kiểm tra MySQL, file .env và chạy "npm run db:init".');
  process.exit(1);
});
