const jwt = require('jsonwebtoken');
const env = require('../config/env');
const pool = require('../config/db');
const AppError = require('../utils/AppError');

// Yêu cầu header: Authorization: Bearer <token>
async function authMiddleware(req, res, next) {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme.toLowerCase() !== 'bearer' || !token) {
    throw new AppError(401, 'Bạn cần đăng nhập để sử dụng chức năng này');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwt.secret, { algorithms: ['HS256'] });
  } catch (error) {
    throw new AppError(401, error.name === 'TokenExpiredError' ? 'Token đã hết hạn' : 'Token không hợp lệ');
  }

  // Token vẫn còn hạn nhưng tài khoản có thể đã bị xóa
  const [users] = await pool.execute(
    'SELECT id, name, email, created_at FROM users WHERE id = ?',
    [payload.sub],
  );
  if (users.length === 0) throw new AppError(401, 'Tài khoản không còn tồn tại');

  req.user = users[0];
  next();
}

module.exports = authMiddleware;
