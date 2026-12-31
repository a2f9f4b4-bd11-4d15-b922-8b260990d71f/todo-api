const mysql = require('mysql2/promise');
const env = require('./env');

const pool = mysql.createPool({ ...env.db, connectionLimit: 10, timezone: 'Z' });

// Dùng UTC ở cả MySQL và Node để thời gian trả về không bị lệch múi giờ
pool.on('connection', (connection) => {
  connection.query("SET time_zone = '+00:00'");
});

module.exports = pool;
